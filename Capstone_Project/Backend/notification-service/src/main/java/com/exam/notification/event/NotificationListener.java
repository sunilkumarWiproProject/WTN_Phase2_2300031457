package com.exam.notification.event;

import com.exam.notification.model.Notification;
import com.exam.notification.repository.NotificationRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

/**
 * Turns Kafka events into stored notifications. The "email" is written to the log,
 * which stands in for a real mail gateway.
 */
@Component
public class NotificationListener {

    private static final Logger log = LoggerFactory.getLogger(NotificationListener.class);

    private final NotificationRepository repo;
    private final ObjectMapper mapper;

    public NotificationListener(NotificationRepository repo, ObjectMapper mapper) {
        this.repo = repo;
        this.mapper = mapper;
    }

    @KafkaListener(topics = "user-registered")
    public void onUserRegistered(String payload) {
        JsonNode n = parse(payload);
        if (n == null) return;
        String name = n.path("fullName").asText();
        String role = n.path("role").asText().toLowerCase();
        if ("PENDING".equals(n.path("status").asText())) {
            save(new Notification(n.path("userId").asLong(), null, "REGISTRATION_PENDING", "Registration received",
                    "Hello " + name + ", your " + role + " registration is waiting for administrator approval."),
                    n.path("email").asText());
            save(new Notification(null, "ADMIN", "APPROVAL_REQUIRED", "Faculty approval needed",
                    name + " (" + n.path("username").asText() + ", " + n.path("email").asText()
                            + ") registered as faculty and is waiting for approval."),
                    "all administrators");
            return;
        }
        save(new Notification(n.path("userId").asLong(), null, "WELCOME", "Welcome to the Exam Portal",
                "Hello " + name + ", your " + role + " account is ready."),
                n.path("email").asText());
    }

    @KafkaListener(topics = "user-status-changed")
    public void onUserStatusChanged(String payload) {
        JsonNode n = parse(payload);
        if (n == null) return;
        boolean approved = "ACTIVE".equals(n.path("status").asText());
        save(new Notification(n.path("userId").asLong(), null, approved ? "ACCOUNT_APPROVED" : "ACCOUNT_REJECTED",
                approved ? "Your faculty account is approved" : "Faculty registration not approved",
                approved
                        ? "Hello " + n.path("fullName").asText() + ", you can now sign in and build your question bank."
                        : "Hello " + n.path("fullName").asText() + ", your faculty registration was not approved. Please contact the administrator."),
                n.path("email").asText());
    }

    @KafkaListener(topics = "exam-scheduled")
    public void onExamScheduled(String payload) {
        JsonNode n = parse(payload);
        if (n == null) return;
        save(new Notification(null, "STUDENT", "EXAM_SCHEDULED", "New exam: " + n.path("title").asText(),
                n.path("subject").asText() + " exam, " + n.path("durationMinutes").asInt() + " minutes. Opens "
                        + n.path("startTime").asText() + ", closes " + n.path("endTime").asText() + "."),
                "all students");
    }

    @KafkaListener(topics = "result-published")
    public void onResultPublished(String payload) {
        JsonNode n = parse(payload);
        if (n == null) return;
        save(new Notification(n.path("studentId").asLong(), null, "RESULT", "Result: " + n.path("examTitle").asText(),
                "You scored " + n.path("score").asInt() + "/" + n.path("totalMarks").asInt() + " ("
                        + n.path("percentage").asDouble() + "%), grade " + n.path("grade").asText() + ", "
                        + (n.path("passed").asBoolean() ? "passed." : "not passed.")),
                n.path("studentEmail").asText());
    }

    private void save(Notification notification, String recipient) {
        repo.save(notification);
        log.info("EMAIL to {} | {} | {}", recipient, notification.getTitle(), notification.getMessage());
    }

    private JsonNode parse(String payload) {
        try {
            return mapper.readTree(payload);
        } catch (Exception e) {
            log.error("Dropping unreadable message: {}", e.getMessage());
            return null;
        }
    }
}
