package com.exam.exam.client;

import feign.FeignException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.cloud.openfeign.FallbackFactory;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

/**
 * Fallback used when question-service is down or the circuit is open.
 * Client errors (4xx) are passed through so a bad request is not reported as an outage.
 */
@Component
public class QuestionClientFallbackFactory implements FallbackFactory<QuestionClient> {

    private static final Logger log = LoggerFactory.getLogger(QuestionClientFallbackFactory.class);

    @Override
    public QuestionClient create(Throwable cause) {
        return new QuestionClient() {
            @Override
            public List<QuestionView> batch(BatchRequest request) {
                throw translate(cause);
            }

            @Override
            public List<QuestionView> random(String subject, String type, String difficulty, int count) {
                throw translate(cause);
            }
        };
    }

    static ResponseStatusException translate(Throwable cause) {
        if (cause instanceof FeignException fe && fe.status() >= 400 && fe.status() < 500) {
            return new ResponseStatusException(HttpStatus.valueOf(fe.status()), "Question service rejected the request");
        }
        log.warn("question-service unavailable, fallback used: {}", cause.toString());
        return new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                "Question service is temporarily unavailable. Please try again shortly.");
    }
}
