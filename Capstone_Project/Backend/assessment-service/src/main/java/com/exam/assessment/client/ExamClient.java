package com.exam.assessment.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

import java.time.LocalDateTime;
import java.util.List;

/** Calls exam-service through Eureka, protected by a Resilience4j circuit breaker. */
@FeignClient(name = "exam-service", fallbackFactory = ExamClientFallbackFactory.class)
public interface ExamClient {

    record ExamSummary(Long id, String title, String subject, String description, int durationMinutes,
                       LocalDateTime startTime, LocalDateTime endTime, int totalMarks, int questionCount,
                       String status, String createdBy) {
    }

    record QuestionItem(Long id, Long questionId, String type, String text, int marks,
                        String optionA, String optionB, String optionC, String optionD,
                        String correctOption, String sampleInput, String sampleOutput, int position) {
    }

    record ExamDetail(ExamSummary exam, List<QuestionItem> questions) {
    }

    @GetMapping("/internal/exams/{id}/full")
    ExamDetail full(@PathVariable("id") Long id);
}
