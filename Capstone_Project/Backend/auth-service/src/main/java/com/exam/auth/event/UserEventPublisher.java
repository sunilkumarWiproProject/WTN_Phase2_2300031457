package com.exam.auth.event;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Component;

import java.time.Instant;

/** Publishes account events. A Kafka outage must never block registration or approval. */
@Component
public class UserEventPublisher {

    public static final String REGISTERED_TOPIC = "user-registered";
    public static final String STATUS_TOPIC = "user-status-changed";
    private static final Logger log = LoggerFactory.getLogger(UserEventPublisher.class);

    public record UserRegisteredEvent(Long userId, String username, String email, String fullName, String role,
                                      String status, String occurredAt) {
    }

    public record UserStatusChangedEvent(Long userId, String username, String email, String fullName, String role,
                                         String status, String changedBy, String occurredAt) {
    }

    private final KafkaTemplate<String, String> kafka;
    private final ObjectMapper mapper;

    public UserEventPublisher(KafkaTemplate<String, String> kafka, ObjectMapper mapper) {
        this.kafka = kafka;
        this.mapper = mapper;
    }

    public void publishRegistered(Long userId, String username, String email, String fullName, String role, String status) {
        send(REGISTERED_TOPIC, userId,
                new UserRegisteredEvent(userId, username, email, fullName, role, status, Instant.now().toString()));
    }

    public void publishStatusChanged(Long userId, String username, String email, String fullName, String role,
                                     String status, String changedBy) {
        send(STATUS_TOPIC, userId,
                new UserStatusChangedEvent(userId, username, email, fullName, role, status, changedBy, Instant.now().toString()));
    }

    private void send(String topic, Long key, Object event) {
        try {
            kafka.send(topic, String.valueOf(key), mapper.writeValueAsString(event));
        } catch (Exception e) {
            log.warn("Could not publish {} event: {}", topic, e.getMessage());
        }
    }
}
