package com.exam.exam.dto;

import com.exam.exam.model.Exam;
import com.exam.exam.model.ExamQuestion;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import java.time.LocalDateTime;
import java.util.List;

public final class ExamDtos {

    private ExamDtos() {
    }

    /** Pick questions at random from the bank instead of listing ids. */
    public record RandomSpec(String subject, String type, String difficulty, @Min(1) @Max(200) int count) {
    }

    public record CreateExamRequest(
            @NotBlank @Size(max = 200) String title,
            @NotBlank @Size(max = 100) String subject,
            @Size(max = 1000) String description,
            @Min(1) @Max(300) int durationMinutes,
            List<Long> questionIds,
            @Valid RandomSpec random) {
    }

    public record ScheduleRequest(@NotNull LocalDateTime startTime, @NotNull LocalDateTime endTime) {
    }

    public record ExamSummary(Long id, String title, String subject, String description, int durationMinutes,
                              LocalDateTime startTime, LocalDateTime endTime, int totalMarks, int questionCount,
                              String status, String createdBy) {
        public static ExamSummary from(Exam e) {
            return new ExamSummary(e.getId(), e.getTitle(), e.getSubject(), e.getDescription(), e.getDurationMinutes(),
                    e.getStartTime(), e.getEndTime(), e.getTotalMarks(), e.getQuestions().size(),
                    e.getStatus().name(), e.getCreatedBy());
        }
    }

    /** Question including the answer key. Never sent to students. */
    public record QuestionItem(Long id, Long questionId, String type, String text, int marks,
                               String optionA, String optionB, String optionC, String optionD,
                               String correctOption, String sampleInput, String sampleOutput, int position) {
        public static QuestionItem from(ExamQuestion q) {
            return new QuestionItem(q.getId(), q.getQuestionId(), q.getType(), q.getText(), q.getMarks(),
                    q.getOptionA(), q.getOptionB(), q.getOptionC(), q.getOptionD(), q.getCorrectOption(),
                    q.getSampleInput(), q.getSampleOutput(), q.getPosition());
        }
    }

    public record ExamDetail(ExamSummary exam, List<QuestionItem> questions) {
        public static ExamDetail from(Exam e) {
            return new ExamDetail(ExamSummary.from(e), e.getQuestions().stream().map(QuestionItem::from).toList());
        }
    }
}
