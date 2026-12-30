package com.exam.question.dto;

import com.exam.question.model.Question;
import jakarta.validation.constraints.*;

import java.util.List;

public final class QuestionDtos {

    private QuestionDtos() {
    }

    public record QuestionRequest(
            @NotNull Question.Type type,
            @NotBlank @Size(max = 100) String subject,
            @Size(max = 100) String topic,
            @NotNull Question.Difficulty difficulty,
            @NotBlank @Size(max = 4000) String text,
            @Min(1) @Max(100) int marks,
            @Size(max = 500) String optionA,
            @Size(max = 500) String optionB,
            @Size(max = 500) String optionC,
            @Size(max = 500) String optionD,
            @Pattern(regexp = "^[A-D]$", message = "must be A, B, C or D") String correctOption,
            @Size(max = 2000) String sampleInput,
            @Size(max = 2000) String sampleOutput) {
    }

    /** Full view including the answer key. Only exposed to faculty/admin and internal callers. */
    public record QuestionDto(Long id, Question.Type type, String subject, String topic,
                              Question.Difficulty difficulty, String text, int marks,
                              String optionA, String optionB, String optionC, String optionD,
                              String correctOption, String sampleInput, String sampleOutput, String createdBy) {
        public static QuestionDto from(Question q) {
            return new QuestionDto(q.getId(), q.getType(), q.getSubject(), q.getTopic(), q.getDifficulty(),
                    q.getText(), q.getMarks(), q.getOptionA(), q.getOptionB(), q.getOptionC(), q.getOptionD(),
                    q.getCorrectOption(), q.getSampleInput(), q.getSampleOutput(), q.getCreatedBy());
        }
    }

    public record BatchRequest(List<Long> ids) {
    }
}
