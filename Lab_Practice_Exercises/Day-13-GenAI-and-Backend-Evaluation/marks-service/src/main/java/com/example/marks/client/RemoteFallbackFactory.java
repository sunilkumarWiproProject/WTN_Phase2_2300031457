package com.example.marks.client;

import org.springframework.cloud.openfeign.FallbackFactory;
import org.springframework.stereotype.Component;

import com.example.marks.exception.ResourceNotFoundException;
import com.example.marks.exception.ServiceUnavailableException;

import feign.FeignException;

/**
 * Circuit breaker fallbacks. A 404 from the remote service is a business answer, so it maps to
 * ResourceNotFoundException. Anything else (timeouts, open circuit, 5xx) maps to a 503.
 */
public final class RemoteFallbackFactory {

    private RemoteFallbackFactory() {
    }

    static RuntimeException translate(String service, Throwable cause) {
        if (cause instanceof FeignException.NotFound) {
            return new ResourceNotFoundException(service + " resource not found");
        }
        return new ServiceUnavailableException(service + " is currently unavailable", cause);
    }

    @Component
    public static class StudentFallbackFactory implements FallbackFactory<StudentClient> {
        @Override
        public StudentClient create(Throwable cause) {
            return id -> {
                throw translate("student-service", cause);
            };
        }
    }

    @Component
    public static class CourseFallbackFactory implements FallbackFactory<CourseClient> {
        @Override
        public CourseClient create(Throwable cause) {
            return id -> {
                throw translate("course-service", cause);
            };
        }
    }
}
