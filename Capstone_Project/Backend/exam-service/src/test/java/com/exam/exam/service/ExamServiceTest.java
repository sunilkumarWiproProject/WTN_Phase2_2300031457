package com.exam.exam.service;

import com.exam.exam.client.QuestionClient;
import com.exam.exam.client.QuestionClient.QuestionView;
import com.exam.exam.client.QuestionClientFallbackFactory;
import com.exam.exam.dto.ExamDtos.*;
import com.exam.exam.event.ExamEventPublisher;
import com.exam.exam.model.Exam;
import com.exam.exam.repository.ExamRepository;
import feign.FeignException;
import feign.Request;
import feign.RequestTemplate;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.util.*;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ExamServiceTest {

    @Mock ExamRepository exams;
    @Mock QuestionClient questions;
    @Mock ExamEventPublisher events;
    ExamService service;

    @BeforeEach
    void setUp() {
        service = new ExamService(exams, questions, events);
    }

    private static QuestionView q(long id, int marks) {
        return new QuestionView(id, "MCQ", "Java", null, "EASY", "Q" + id, marks, "a", "b", "c", "d", "A", null, null);
    }

    private static Exam exam(int duration) {
        Exam e = new Exam();
        e.setId(1L);
        e.setTitle("T");
        e.setSubject("Java");
        e.setDurationMinutes(duration);
        e.setCreatedBy("fac");
        return e;
    }

    @Test
    void createsSixtyQuestionExamWithSnapshotAndTotalMarks() {
        List<Long> ids = new ArrayList<>();
        List<QuestionView> views = new ArrayList<>();
        for (long i = 1; i <= 60; i++) {
            ids.add(i);
            views.add(q(i, 1));
        }
        Collections.reverse(views); // bank returns them in a different order than requested
        when(questions.batch(any())).thenReturn(views);
        when(exams.save(any(Exam.class))).thenAnswer(i -> i.getArgument(0));

        ExamDetail d = service.create(new CreateExamRequest("Final", "Java", null, 60, ids, null), "fac");

        assertEquals(60, d.questions().size());
        assertEquals(60, d.exam().totalMarks());
        assertEquals(60, d.exam().durationMinutes());
        assertEquals(1L, d.questions().get(0).questionId(), "requested order is preserved");
        assertEquals("DRAFT", d.exam().status());
    }

    @Test
    void randomSelectionIsDelegatedToQuestionService() {
        when(questions.random("Java", null, "EASY", 2)).thenReturn(List.of(q(1, 2), q(2, 3)));
        when(exams.save(any(Exam.class))).thenAnswer(i -> i.getArgument(0));

        ExamDetail d = service.create(
                new CreateExamRequest("Quiz", "Java", null, 30, null, new RandomSpec("Java", null, "EASY", 2)), "fac");

        assertEquals(5, d.exam().totalMarks());
    }

    @Test
    void mustProvideExactlyOneSourceOfQuestions() {
        assertThrows(ResponseStatusException.class,
                () -> service.create(new CreateExamRequest("t", "s", null, 10, null, null), "f"));
        assertThrows(ResponseStatusException.class,
                () -> service.create(new CreateExamRequest("t", "s", null, 10, List.of(1L),
                        new RandomSpec(null, null, null, 1)), "f"));
    }

    @Test
    void unknownQuestionIdIsRejected() {
        when(questions.batch(any())).thenReturn(List.of(q(1, 1)));

        var ex = assertThrows(ResponseStatusException.class,
                () -> service.create(new CreateExamRequest("t", "s", null, 10, List.of(1L, 2L), null), "f"));

        assertEquals(400, ex.getStatusCode().value());
        verify(exams, never()).save(any());
    }

    @Test
    void duplicateQuestionIdsAreRejected() {
        assertThrows(ResponseStatusException.class,
                () -> service.create(new CreateExamRequest("t", "s", null, 10, List.of(1L, 1L), null), "f"));
    }

    @Test
    void schedulingSetsWindowStatusAndPublishesEvent() {
        Exam e = exam(60);
        when(exams.findById(1L)).thenReturn(Optional.of(e));
        LocalDateTime start = LocalDateTime.now().plusDays(1);

        ExamSummary s = service.schedule(1L, new ScheduleRequest(start, start.plusMinutes(90)), "fac");

        assertEquals("SCHEDULED", s.status());
        verify(events).publishScheduled(eq(1L), any(), any(), eq(60), eq(start), eq(start.plusMinutes(90)), eq("fac"));
    }

    @Test
    void windowShorterThanDurationIsRejected() {
        when(exams.findById(1L)).thenReturn(Optional.of(exam(60)));
        LocalDateTime start = LocalDateTime.now().plusDays(1);

        assertThrows(ResponseStatusException.class,
                () -> service.schedule(1L, new ScheduleRequest(start, start.plusMinutes(30)), "fac"));
        verifyNoInteractions(events);
    }

    @Test
    void endBeforeStartAndPastWindowsAreRejected() {
        when(exams.findById(1L)).thenReturn(Optional.of(exam(10)));
        LocalDateTime now = LocalDateTime.now();

        assertThrows(ResponseStatusException.class,
                () -> service.schedule(1L, new ScheduleRequest(now.plusHours(2), now.plusHours(1)), "f"));
        assertThrows(ResponseStatusException.class,
                () -> service.schedule(1L, new ScheduleRequest(now.minusHours(3), now.minusHours(1)), "f"));
    }

    @Test
    void studentsCannotSeeDraftExams() {
        when(exams.findById(1L)).thenReturn(Optional.of(exam(10)));

        var ex = assertThrows(ResponseStatusException.class, () -> service.summary(1L, true));

        assertEquals(404, ex.getStatusCode().value());
    }

    @Test
    void scheduledExamCannotBeDeleted() {
        Exam e = exam(10);
        e.setStatus(Exam.Status.SCHEDULED);
        when(exams.findById(1L)).thenReturn(Optional.of(e));

        var ex = assertThrows(ResponseStatusException.class, () -> service.delete(1L));

        assertEquals(409, ex.getStatusCode().value());
    }

    // ---- circuit breaker fallback behaviour

    @Test
    void fallbackReports503WhenQuestionServiceIsDown() {
        var factory = new QuestionClientFallbackFactory();
        QuestionClient fallback = factory.create(new RuntimeException("Connection refused"));

        var ex = assertThrows(ResponseStatusException.class,
                () -> fallback.batch(new QuestionClient.BatchRequest(List.of(1L))));

        assertEquals(503, ex.getStatusCode().value());
    }

    @Test
    void fallbackPassesThroughClientErrors() {
        Request req = Request.create(Request.HttpMethod.GET, "http://q", Map.of(), null, StandardCharsets.UTF_8, new RequestTemplate());
        FeignException bad = new FeignException.BadRequest("bad", req, null, null);
        QuestionClient fallback = new QuestionClientFallbackFactory().create(bad);

        var ex = assertThrows(ResponseStatusException.class, () -> fallback.random("Java", null, null, 99));

        assertEquals(400, ex.getStatusCode().value());
    }
}
