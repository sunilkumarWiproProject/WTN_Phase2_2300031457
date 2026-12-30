package com.exam.assessment.client;

import feign.FeignException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.cloud.openfeign.FallbackFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

@Component
public class ExamClientFallbackFactory implements FallbackFactory<ExamClient> {

    private static final Logger log = LoggerFactory.getLogger(ExamClientFallbackFactory.class);

    @Override
    public ExamClient create(Throwable cause) {
        return id -> {
            if (cause instanceof FeignException fe && fe.status() >= 400 && fe.status() < 500) {
                throw new ResponseStatusException(HttpStatus.valueOf(fe.status()), "Exam not found or not accessible");
            }
            log.warn("exam-service unavailable, fallback used: {}", cause.toString());
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                    "Exam service is temporarily unavailable. Your saved answers are safe, please retry in a moment.");
        };
    }
}
