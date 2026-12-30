package com.exam.assessment.service;

import com.exam.assessment.client.ExamClient;
import com.exam.assessment.client.ExamClient.ExamDetail;
import com.exam.assessment.dto.AssessmentDtos.*;
import com.exam.assessment.event.SubmissionEventPublisher;
import com.exam.assessment.model.Attempt;
import com.exam.assessment.model.AttemptAnswer;
import com.exam.assessment.repository.AnswerRepository;
import com.exam.assessment.repository.AttemptRepository;
import com.exam.common.security.AuthUser;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.List;

@Service
public class AssessmentService {

    private static final Logger log = LoggerFactory.getLogger(AssessmentService.class);

    private final AttemptRepository attempts;
    private final AnswerRepository answers;
    private final ExamClient exams;
    private final SubmissionEventPublisher events;
    private final long graceSeconds;

    public AssessmentService(AttemptRepository attempts, AnswerRepository answers, ExamClient exams,
                             SubmissionEventPublisher events,
                             @Value("${app.assessment.grace-seconds:5}") long graceSeconds) {
        this.attempts = attempts;
        this.answers = answers;
        this.exams = exams;
        this.events = events;
        this.graceSeconds = graceSeconds;
    }

    // ---------------------------------------------------------------- student flow

    /** Starts the exam, or resumes the same attempt if the student reloads the page. */
    public AttemptView start(Long examId, AuthUser user) {
        ExamDetail exam = exams.full(examId);
        var summary = exam.exam();
        LocalDateTime now = LocalDateTime.now();
        if (!"SCHEDULED".equals(summary.status()) || summary.startTime() == null) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This exam is not scheduled");
        }
        var existing = attempts.findByExamIdAndStudentId(examId, user.userId());
        if (existing.isPresent()) {
            return view(existing.get(), exam);
        }
        if (now.isBefore(summary.startTime())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "The exam has not started yet");
        }
        if (!now.isBefore(summary.endTime())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "The exam window has closed");
        }
        Attempt a = new Attempt();
        a.setExamId(examId);
        a.setExamTitle(summary.title());
        a.setStudentId(user.userId());
        a.setStudentName(user.username());
        a.setStudentEmail(user.email());
        a.setStartedAt(now);
        LocalDateTime byDuration = now.plusMinutes(summary.durationMinutes());
        a.setDeadline(byDuration.isAfter(summary.endTime()) ? summary.endTime() : byDuration);
        a.setTotalMarks(summary.totalMarks());
        try {
            a = attempts.save(a);
        } catch (DataIntegrityViolationException e) {
            // double click on "Start": the unique (exam, student) constraint wins, return the existing attempt
            a = attempts.findByExamIdAndStudentId(examId, user.userId()).orElseThrow(() -> e);
        }
        return view(a, exam);
    }

    public AttemptView get(Long attemptId, AuthUser user) {
        Attempt a = ownAttempt(attemptId, user);
        if (a.getStatus() != Attempt.Status.IN_PROGRESS) {
            return view(a, null);
        }
        return view(a, exams.full(a.getExamId()));
    }

    public void saveAnswer(Long attemptId, SaveAnswerRequest r, AuthUser user) {
        Attempt a = ownAttempt(attemptId, user);
        if (a.getStatus() != Attempt.Status.IN_PROGRESS) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This attempt is already submitted");
        }
        if (!LocalDateTime.now().isBefore(a.getDeadline())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Time is up, answers are no longer accepted");
        }
        AttemptAnswer ans = answers.findByAttemptIdAndExamQuestionId(attemptId, r.examQuestionId())
                .orElseGet(() -> {
                    AttemptAnswer n = new AttemptAnswer();
                    n.setAttempt(a);
                    n.setExamQuestionId(r.examQuestionId());
                    return n;
                });
        ans.setSelectedOption(r.selectedOption());
        ans.setCodeAnswer(r.codeAnswer());
        answers.save(ans);
    }

    public AttemptSummary submit(Long attemptId, AuthUser user) {
        Attempt a = ownAttempt(attemptId, user);
        if (a.getStatus() != Attempt.Status.IN_PROGRESS) {
            return AttemptSummary.from(a);
        }
        return AttemptSummary.from(finish(a));
    }

    public List<AttemptSummary> mine(AuthUser user) {
        return attempts.findByStudentIdOrderByStartedAtDesc(user.userId()).stream().map(AttemptSummary::from).toList();
    }

    // ---------------------------------------------------------------- faculty flow

    public List<AttemptSummary> forExam(Long examId) {
        return attempts.findByExamIdOrderByStudentNameAsc(examId).stream().map(AttemptSummary::from).toList();
    }

    public AttemptReview review(Long attemptId) {
        Attempt a = find(attemptId);
        return new AttemptReview(AttemptSummary.from(a), a.getAnswers().stream().map(ReviewAnswer::from).toList());
    }

    /** Faculty award marks to a programming answer. */
    public AttemptReview grade(Long attemptId, GradeRequest r) {
        Attempt a = find(attemptId);
        if (a.getStatus() == Attempt.Status.IN_PROGRESS) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "The attempt is still in progress");
        }
        AttemptAnswer ans = a.getAnswers().stream().filter(x -> x.getExamQuestionId().equals(r.examQuestionId()))
                .findFirst().orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Answer not found"));
        if (!"PROGRAMMING".equals(ans.getQuestionType())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Only programming answers are graded manually");
        }
        if (ans.getMaxMarks() != null && r.marks() > ans.getMaxMarks()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Marks cannot exceed " + ans.getMaxMarks());
        }
        ans.setMarksAwarded(r.marks());
        a.setScore(a.getAnswers().stream().mapToInt(x -> x.getMarksAwarded() == null ? 0 : x.getMarksAwarded()).sum());
        a.setPendingReview(a.getAnswers().stream().anyMatch(x -> "PROGRAMMING".equals(x.getQuestionType())
                && x.getMarksAwarded() == null));
        a = attempts.save(a);
        events.publish(a);
        return new AttemptReview(AttemptSummary.from(a), a.getAnswers().stream().map(ReviewAnswer::from).toList());
    }

    // ---------------------------------------------------------------- timer enforcement

    /** Submits attempts whose time ran out even if the browser was closed. */
    @Scheduled(fixedDelayString = "${app.assessment.auto-submit-interval-ms:30000}")
    public void autoSubmitExpired() {
        LocalDateTime cutoff = LocalDateTime.now().minusSeconds(graceSeconds);
        for (Attempt a : attempts.findByStatusAndDeadlineBefore(Attempt.Status.IN_PROGRESS, cutoff)) {
            try {
                finish(a);
                log.info("Auto-submitted attempt {} (exam {})", a.getId(), a.getExamId());
            } catch (Exception e) {
                log.warn("Auto-submit of attempt {} postponed: {}", a.getId(), e.getMessage());
            }
        }
    }

    // ---------------------------------------------------------------- internals

    private Attempt finish(Attempt a) {
        ExamDetail exam = exams.full(a.getExamId());
        LocalDateTime now = LocalDateTime.now();
        boolean late = now.isAfter(a.getDeadline().plusSeconds(graceSeconds));
        Evaluator.evaluate(a, exam.questions());
        a.setStatus(late ? Attempt.Status.AUTO_SUBMITTED : Attempt.Status.SUBMITTED);
        a.setSubmittedAt(late ? a.getDeadline() : now);
        Attempt saved = attempts.save(a);
        events.publish(saved);
        return saved;
    }

    private AttemptView view(Attempt a, ExamDetail exam) {
        boolean running = a.getStatus() == Attempt.Status.IN_PROGRESS;
        long remaining = running ? Math.max(0, Duration.between(LocalDateTime.now(), a.getDeadline()).getSeconds()) : 0;
        List<PaperQuestion> paper = (!running || exam == null) ? List.of() : exam.questions().stream()
                .map(q -> new PaperQuestion(q.id(), q.type(), q.text(), q.marks(), q.optionA(), q.optionB(),
                        q.optionC(), q.optionD(), q.sampleInput(), q.sampleOutput(), q.position()))
                .toList();
        List<SavedAnswer> saved = a.getAnswers().stream()
                .map(x -> new SavedAnswer(x.getExamQuestionId(), x.getSelectedOption(), x.getCodeAnswer())).toList();
        return new AttemptView(a.getId(), a.getExamId(), a.getExamTitle(), a.getStatus().name(), a.getStartedAt(),
                a.getDeadline(), remaining, running ? null : a.getScore(), a.getTotalMarks(),
                a.isPendingReview(), paper, saved);
    }

    private Attempt ownAttempt(Long id, AuthUser user) {
        Attempt a = find(id);
        if (!a.getStudentId().equals(user.userId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "This is not your attempt");
        }
        return a;
    }

    private Attempt find(Long id) {
        return attempts.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Attempt not found"));
    }
}
