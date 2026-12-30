package com.exam.gateway;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Index at the gateway root, so opening http://localhost:9000 in a browser explains what the
 * gateway does instead of showing a 404. It is public and contains no data, only route names.
 */
@RestController
public class GatewayIndexController {

    private final String frontendUrl;

    public GatewayIndexController(@Value("${app.frontend-url:http://localhost:5173}") String frontendUrl) {
        this.frontendUrl = frontendUrl;
    }

    @GetMapping("/")
    public Map<String, Object> index() {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("name", "Online Examination and Assessment System - API Gateway");
        m.put("status", "UP");
        m.put("about", "Single entry point for all REST APIs. Validates the JWT and routes requests to the "
                + "microservices registered in Eureka. Open the web app at the 'frontend' link.");
        m.put("frontend", frontendUrl);
        m.put("authentication", "POST /api/auth/login returns a JWT; send it as 'Authorization: Bearer <token>'. "
                + "Only /api/auth/login, /api/auth/register and /api/auth/logout are public.");
        m.put("routes", List.of(
                route("/api/auth/**", "auth-service", "Registration, login, users and roles"),
                route("/api/questions/**", "question-service", "Question bank (MCQ and programming)"),
                route("/api/exams/**", "exam-service", "Exam creation and scheduling"),
                route("/api/assessments/**", "assessment-service", "Taking exams, timer, auto-evaluation, grading"),
                route("/api/results/**", "result-service", "Results, ranking and analytics"),
                route("/api/notifications/**", "notification-service", "User notifications")));
        m.put("links", Map.of(
                "swaggerUi", "/swagger-ui.html",
                "health", "/actuator/health",
                "info", "/actuator/info",
                "eureka", "http://localhost:8761",
                "kafkaUi", "http://localhost:8090"));
        return m;
    }

    private static Map<String, String> route(String path, String service, String purpose) {
        Map<String, String> r = new LinkedHashMap<>();
        r.put("path", path);
        r.put("service", service);
        r.put("purpose", purpose);
        return r;
    }
}
