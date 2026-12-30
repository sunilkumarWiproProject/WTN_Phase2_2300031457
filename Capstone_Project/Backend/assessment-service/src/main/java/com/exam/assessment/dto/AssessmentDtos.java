package com.exam.assessment.dto;

import com.exam.assessment.model.Attempt;
import com.exam.assessment.model.AttemptAnswer;
import jakarta.validation.constraints.*;

import java.time.LocalDateTime;
import java.util.List;

public final class AssessmentDtos {

    private AssessmentDtos() {
    }

    public record SaveAnswerRequest(
            @NotNull Long examQuestionId,
            @Pattern(regexp = "^[A-D]$", message = "must be A, B, C or D") String selectedOption,
            @Size(max = 10000) String codeAnswer) {
    }

    public record GradeRequest(@NotNull Long examQuestionId, @Min(0) int marks) {
    }

    /** A question as seen by the student: no answer key. */
    public record PaperQuestion(Long id, String type, String text, int marks, String optionA, String optionB,
                                String optionC, String optionD, String sampleInput, String sampleOutput,
                                int position) {
    }

    public record SavedAnswer(Long examQuestionId, String selectedOption, String codeAnswer) {
    }

    public record AttemptView(Long attemptId, Long examId, String examTitle, String status,
                              LocalDateTime startedAt, LocalDateTime deadline, long remainingSeconds,
                              Integer score, Integer totalMarks, boolean pendingReview,
                              List<PaperQuestion> questions, List<SavedAnswer> answers) {
    }

    public record AttemptSummary(Long id, Long examId, String examTitle, Long studentId, String studentName,
                                 String status, Integer score, Integer totalMarks, boolean pendingReview,
                                 LocalDateTime startedAt, LocalDateTime submittedAt) {
        public static AttemptSummary from(Attempt a) {
            return new AttemptSummary(a.getId(), a.getExamId(), a.getExamTitle(), a.getStudentId(),
                    a.getStudentName(), a.getStatus().name(), a.getScore(), a.getTotalMarks(), a.isPendingReview(),
                    a.getStartedAt(), a.getSubmittedAt());
        }
    }

    public record ReviewAnswer(Long examQuestionId, String questionType, String questionText, Integer maxMarks,
                               String selectedOption, String correctOption, String codeAnswer, Integer marksAwarded) {
        public static ReviewAnswer from(AttemptAnswer a) {
            return new ReviewAnswer(a.getExamQuestionId(), a.getQuestionType(), a.getQuestionText(), a.getMaxMarks(),
                    a.getSelectedOption(), a.getCorrectOption(), a.getCodeAnswer(), a.getMarksAwarded());
        }
    }

    public record AttemptReview(AttemptSummary attempt, List<ReviewAnswer> answers) {
    }
}
