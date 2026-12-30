package com.exam.exam.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;

import java.util.List;

/** Calls question-service through Eureka. Wrapped in a Resilience4j circuit breaker with a fallback. */
@FeignClient(name = "question-service", fallbackFactory = QuestionClientFallbackFactory.class)
public interface QuestionClient {

    record QuestionView(Long id, String type, String subject, String topic, String difficulty, String text, int marks,
                        String optionA, String optionB, String optionC, String optionD, String correctOption,
                        String sampleInput, String sampleOutput) {
    }

    record BatchRequest(List<Long> ids) {
    }

    @PostMapping("/internal/questions/batch")
    List<QuestionView> batch(@RequestBody BatchRequest request);

    @GetMapping("/internal/questions/random")
    List<QuestionView> random(@RequestParam(value = "subject", required = false) String subject,
                              @RequestParam(value = "type", required = false) String type,
                              @RequestParam(value = "difficulty", required = false) String difficulty,
                              @RequestParam("count") int count);
}
