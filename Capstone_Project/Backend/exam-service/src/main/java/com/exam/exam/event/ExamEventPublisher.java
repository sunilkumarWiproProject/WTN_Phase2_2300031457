package com.exam.exam.event;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;

@Component
public class ExamEventPublisher {

    public static final String TOPIC = "exam-scheduled";
    private static final Logger log = LoggerFactory.getLogger(ExamEventPublisher.class);

    public record ExamScheduledEvent(Long examId, String title, String subject, int durationMinutes,
                                     String startTime, String endTime, String scheduledBy) {
    }

    private final KafkaTemplate<String, String> kafka;
    private final ObjectMapper mapper;

    public ExamEventPublisher(KafkaTemplate<String, String> kafka, ObjectMapper mapper) {
        this.kafka = kafka;
        this.mapper = mapper;
    }

    public void publishScheduled(Long examId, String title, String subject, int duration,
                                 LocalDateTime start, LocalDateTime end, String by) {
        try {
            kafka.send(TOPIC, String.valueOf(examId), mapper.writeValueAsString(
                    new ExamScheduledEvent(examId, title, subject, duration, start.toString(), end.toString(), by)));
        } catch (Exception e) {
            log.warn("Could not publish {} event: {}", TOPIC, e.getMessage());
        }
    }
}
