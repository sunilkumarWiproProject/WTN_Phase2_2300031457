package com.exam.assessment.service;

import com.exam.assessment.client.ExamClient;
import com.exam.assessment.client.ExamClient.ExamDetail;
import com.exam.assessment.client.ExamClient.ExamSummary;
import com.exam.assessment.client.ExamClient.QuestionItem;
import com.exam.assessment.dto.AssessmentDtos.AttemptSummary;
import com.exam.assessment.dto.AssessmentDtos.AttemptView;
import com.exam.assessment.dto.AssessmentDtos.SaveAnswerRequest;
import com.exam.assessment.event.SubmissionEventPublisher;
import com.exam.assessment.model.Attempt;
import com.exam.assessment.repository.AnswerRepository;
import com.exam.assessment.repository.AttemptRepository;
import com.exam.common.security.AuthUser;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AssessmentServiceTest {

    @Mock AttemptRepository attempts;
    @Mock AnswerRepository answers;
    @Mock ExamClient exams;
    @Mock SubmissionEventPublisher events;

    AssessmentService service;
    final AuthUser student = new AuthUser(10L, "stu", "stu@x.com", "STUDENT");

    @BeforeEach
    void setUp() {
        service = new AssessmentService(attempts, answers, exams, events, 5);
    }

    private ExamDetail exam(LocalDateTime start, LocalDateTime end, String status) {
        var summary = new ExamSummary(1L, "Java Final", "Java", null, 60, start, end, 2, 2, status, "fac");
        var q1 = new QuestionItem(100L, 1L, "MCQ", "Q1", 1, "a", "b", "c", "d", "A", null, null, 1);
        var q2 = new QuestionItem(101L, 2L, "MCQ", "Q2", 1, "a", "b", "c", "d", "B", null, null, 2);
        return new ExamDetail(summary, List.of(q1, q2));
    }

    private Attempt running(LocalDateTime deadline) {
        Attempt a = new Attempt();
        a.setId(5L);
        a.setExamId(1L);
        a.setExamTitle("Java Final");
        a.setStudentId(10L);
        a.setStudentName("stu");
        a.setStartedAt(LocalDateTime.now().minusMinutes(10));
        a.setDeadline(deadline);
        return a;
    }

    @Test
    void startRejectedBeforeWindowOpens() {
        when(exams.full(1L)).thenReturn(exam(LocalDateTime.now().plusHours(1), LocalDateTime.now().plusHours(3), "SCHEDULED"));
        when(attempts.findByExamIdAndStudentId(1L, 10L)).thenReturn(Optional.empty());

        var ex = assertThrows(ResponseStatusException.class, () -> service.start(1L, student));

        assertEquals(409, ex.getStatusCode().value());
        verify(attempts, never()).save(any());
    }

    @Test
    void startRejectedAfterWindowCloses() {
        when(exams.full(1L)).thenReturn(exam(LocalDateTime.now().minusHours(3), LocalDateTime.now().minusHours(1), "SCHEDULED"));
        when(attempts.findByExamIdAndStudentId(1L, 10L)).thenReturn(Optional.empty());

        assertThrows(ResponseStatusException.class, () -> service.start(1L, student));
    }

    @Test
    void startRejectedForDraftExam() {
        when(exams.full(1L)).thenReturn(exam(null, null, "DRAFT"));

        assertThrows(ResponseStatusException.class, () -> service.start(1L, student));
    }

    @Test
    void deadlineIsDurationOrWindowEndWhicheverIsEarlier() {
        LocalDateTime end = LocalDateTime.now().plusMinutes(20);   // window closes before the 60 minutes are over
        when(exams.full(1L)).thenReturn(exam(LocalDateTime.now().minusMinutes(5), end, "SCHEDULED"));
        when(attempts.findByExamIdAndStudentId(1L, 10L)).thenReturn(Optional.empty());
        when(attempts.save(any(Attempt.class))).thenAnswer(i -> {
            Attempt a = i.getArgument(0);
            a.setId(5L);
            return a;
        });

        AttemptView view = service.start(1L, student);

        assertEquals(end, view.deadline());
        assertEquals(2, view.questions().size());
        assertTrue(view.remainingSeconds() > 19 * 60 && view.remainingSeconds() <= 20 * 60);
    }

    @Test
    void questionsSentToStudentCarryNoAnswerKey() {
        when(exams.full(1L)).thenReturn(exam(LocalDateTime.now().minusMinutes(5), LocalDateTime.now().plusHours(2), "SCHEDULED"));
        when(attempts.findByExamIdAndStudentId(1L, 10L)).thenReturn(Optional.of(running(LocalDateTime.now().plusMinutes(30))));

        AttemptView view = service.start(1L, student);   // resume

        assertEquals(2, view.questions().size());
        assertTrue(java.util.Arrays.stream(com.exam.assessment.dto.AssessmentDtos.PaperQuestion.class.getRecordComponents())
                .noneMatch(c -> c.getName().toLowerCase().contains("correct")));
    }

    @Test
    void answerAfterDeadlineIsRejected() {
        when(attempts.findById(5L)).thenReturn(Optional.of(running(LocalDateTime.now().minusSeconds(1))));

        var ex = assertThrows(ResponseStatusException.class,
                () -> service.saveAnswer(5L, new SaveAnswerRequest(100L, "A", null), student));

        assertEquals(409, ex.getStatusCode().value());
        verify(answers, never()).save(any());
    }

    @Test
    void studentCannotTouchAnotherStudentsAttempt() {
        Attempt a = running(LocalDateTime.now().plusMinutes(30));
        a.setStudentId(99L);
        when(attempts.findById(5L)).thenReturn(Optional.of(a));

        var ex = assertThrows(ResponseStatusException.class, () -> service.submit(5L, student));

        assertEquals(403, ex.getStatusCode().value());
    }

    @Test
    void submitEvaluatesAndPublishesEvent() {
        Attempt a = running(LocalDateTime.now().plusMinutes(30));
        var ans = new com.exam.assessment.model.AttemptAnswer();
        ans.setAttempt(a);
        ans.setExamQuestionId(100L);
        ans.setSelectedOption("A");
        a.getAnswers().add(ans);
        when(attempts.findById(5L)).thenReturn(Optional.of(a));
        when(exams.full(1L)).thenReturn(exam(LocalDateTime.now().minusMinutes(10), LocalDateTime.now().plusHours(1), "SCHEDULED"));
        when(attempts.save(any(Attempt.class))).thenAnswer(i -> i.getArgument(0));

        AttemptSummary result = service.submit(5L, student);

        assertEquals("SUBMITTED", result.status());
        assertEquals(1, result.score());
        assertEquals(2, result.totalMarks());
        verify(events).publish(any(Attempt.class));
    }

    @Test
    void lateSubmitIsMarkedAutoSubmitted() {
        Attempt a = running(LocalDateTime.now().minusMinutes(2));
        when(attempts.findById(5L)).thenReturn(Optional.of(a));
        when(exams.full(1L)).thenReturn(exam(LocalDateTime.now().minusHours(2), LocalDateTime.now().plusHours(1), "SCHEDULED"));
        when(attempts.save(any(Attempt.class))).thenAnswer(i -> i.getArgument(0));

        AttemptSummary result = service.submit(5L, student);

        assertEquals("AUTO_SUBMITTED", result.status());
    }

    @Test
    void submittingTwiceDoesNotEvaluateAgain() {
        Attempt a = running(LocalDateTime.now().plusMinutes(30));
        a.setStatus(Attempt.Status.SUBMITTED);
        a.setScore(1);
        a.setTotalMarks(2);
        when(attempts.findById(5L)).thenReturn(Optional.of(a));

        AttemptSummary result = service.submit(5L, student);

        assertEquals("SUBMITTED", result.status());
        verifyNoInteractions(exams, events);
    }

    @Test
    void expiredAttemptsAreAutoSubmittedBySchedulerAndFailuresDoNotStopTheBatch() {
        Attempt bad = running(LocalDateTime.now().minusMinutes(5));
        bad.setId(1L);
        Attempt good = running(LocalDateTime.now().minusMinutes(5));
        good.setId(2L);
        good.setExamId(2L);
        when(attempts.findByStatusAndDeadlineBefore(eq(Attempt.Status.IN_PROGRESS), any())).thenReturn(List.of(bad, good));
        when(exams.full(1L)).thenThrow(new ResponseStatusException(org.springframework.http.HttpStatus.SERVICE_UNAVAILABLE));
        when(exams.full(2L)).thenReturn(exam(LocalDateTime.now().minusHours(2), LocalDateTime.now().plusHours(1), "SCHEDULED"));
        when(attempts.save(any(Attempt.class))).thenAnswer(i -> i.getArgument(0));

        service.autoSubmitExpired();

        assertEquals(Attempt.Status.IN_PROGRESS, bad.getStatus());
        assertEquals(Attempt.Status.AUTO_SUBMITTED, good.getStatus());
    }
}
