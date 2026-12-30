package com.exam.assessment.event;

import com.exam.assessment.model.Attempt;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Component;

@Component
public class SubmissionEventPublisher {

    public static final String TOPIC = "exam-submitted";
    private static final Logger log = LoggerFactory.getLogger(SubmissionEventPublisher.class);

    public record ExamSubmittedEvent(Long attemptId, Long examId, String examTitle, Long studentId,
                                     String studentName, String studentEmail, int score, int totalMarks,
                                     boolean pendingReview, String status, String submittedAt) {
    }

    private final KafkaTemplate<String, String> kafka;
    private final ObjectMapper mapper;

    public SubmissionEventPublisher(KafkaTemplate<String, String> kafka, ObjectMapper mapper) {
        this.kafka = kafka;
        this.mapper = mapper;
    }

    public void publish(Attempt a) {
        try {
            var event = new ExamSubmittedEvent(a.getId(), a.getExamId(), a.getExamTitle(), a.getStudentId(),
                    a.getStudentName(), a.getStudentEmail(), a.getScore() == null ? 0 : a.getScore(),
                    a.getTotalMarks() == null ? 0 : a.getTotalMarks(), a.isPendingReview(), a.getStatus().name(),
                    a.getSubmittedAt() == null ? null : a.getSubmittedAt().toString());
            kafka.send(TOPIC, String.valueOf(a.getId()), mapper.writeValueAsString(event));
        } catch (Exception e) {
            log.warn("Could not publish {} event for attempt {}: {}", TOPIC, a.getId(), e.getMessage());
        }
    }
}
