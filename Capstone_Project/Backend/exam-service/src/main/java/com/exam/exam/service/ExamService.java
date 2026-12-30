package com.exam.exam.service;

import com.exam.exam.client.QuestionClient;
import com.exam.exam.client.QuestionClient.QuestionView;
import com.exam.exam.dto.ExamDtos.*;
import com.exam.exam.event.ExamEventPublisher;
import com.exam.exam.model.Exam;
import com.exam.exam.model.ExamQuestion;
import com.exam.exam.repository.ExamRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class ExamService {

    private final ExamRepository exams;
    private final QuestionClient questions;
    private final ExamEventPublisher events;

    public ExamService(ExamRepository exams, QuestionClient questions, ExamEventPublisher events) {
        this.exams = exams;
        this.questions = questions;
        this.events = events;
    }

    public ExamDetail create(CreateExamRequest r, String createdBy) {
        List<QuestionView> picked = pickQuestions(r);
        Exam e = new Exam();
        e.setTitle(r.title());
        e.setSubject(r.subject());
        e.setDescription(r.description());
        e.setDurationMinutes(r.durationMinutes());
        e.setCreatedBy(createdBy);
        int pos = 1;
        int total = 0;
        for (QuestionView q : picked) {
            ExamQuestion eq = new ExamQuestion();
            eq.setExam(e);
            eq.setQuestionId(q.id());
            eq.setType(q.type());
            eq.setText(q.text());
            eq.setMarks(q.marks());
            eq.setOptionA(q.optionA());
            eq.setOptionB(q.optionB());
            eq.setOptionC(q.optionC());
            eq.setOptionD(q.optionD());
            eq.setCorrectOption(q.correctOption());
            eq.setSampleInput(q.sampleInput());
            eq.setSampleOutput(q.sampleOutput());
            eq.setPosition(pos++);
            total += q.marks();
            e.getQuestions().add(eq);
        }
        e.setTotalMarks(total);
        return ExamDetail.from(exams.save(e));
    }

    private List<QuestionView> pickQuestions(CreateExamRequest r) {
        boolean hasIds = r.questionIds() != null && !r.questionIds().isEmpty();
        if (hasIds == (r.random() != null)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Provide either questionIds or random, but not both");
        }
        if (r.random() != null) {
            RandomSpec s = r.random();
            return questions.random(s.subject(), s.type(), s.difficulty(), s.count());
        }
        if (new HashSet<>(r.questionIds()).size() != r.questionIds().size()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Duplicate question ids");
        }
        Map<Long, QuestionView> byId = questions.batch(new QuestionClient.BatchRequest(r.questionIds())).stream()
                .collect(Collectors.toMap(QuestionView::id, Function.identity()));
        return r.questionIds().stream().map(id -> {
            QuestionView q = byId.get(id);
            if (q == null) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Question " + id + " does not exist");
            }
            return q;
        }).toList();
    }

    @Transactional
    public ExamSummary schedule(Long id, ScheduleRequest r, String by) {
        Exam e = find(id);
        if (!r.endTime().isAfter(r.startTime())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "endTime must be after startTime");
        }
        if (Duration.between(r.startTime(), r.endTime()).toMinutes() < e.getDurationMinutes()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "The exam window must be at least as long as the " + e.getDurationMinutes() + " minute duration");
        }
        if (!r.endTime().isAfter(LocalDateTime.now())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "endTime is in the past");
        }
        e.setStartTime(r.startTime());
        e.setEndTime(r.endTime());
        e.setStatus(Exam.Status.SCHEDULED);
        events.publishScheduled(e.getId(), e.getTitle(), e.getSubject(), e.getDurationMinutes(),
                r.startTime(), r.endTime(), by);
        return ExamSummary.from(e);
    }

    @Transactional(readOnly = true)
    public List<ExamSummary> list(boolean scheduledOnly) {
        List<Exam> list = scheduledOnly
                ? exams.findByStatusOrderByStartTimeDesc(Exam.Status.SCHEDULED)
                : exams.findAllByOrderByIdDesc();
        return list.stream().map(ExamSummary::from).toList();
    }

    @Transactional(readOnly = true)
    public ExamSummary summary(Long id, boolean scheduledOnly) {
        Exam e = find(id);
        if (scheduledOnly && e.getStatus() != Exam.Status.SCHEDULED) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Exam not found");
        }
        return ExamSummary.from(e);
    }

    @Transactional(readOnly = true)
    public ExamDetail detail(Long id) {
        return ExamDetail.from(find(id));
    }

    @Transactional
    public void delete(Long id) {
        Exam e = find(id);
        if (e.getStatus() == Exam.Status.SCHEDULED) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "A scheduled exam cannot be deleted");
        }
        exams.delete(e);
    }

    private Exam find(Long id) {
        return exams.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Exam not found"));
    }
}
