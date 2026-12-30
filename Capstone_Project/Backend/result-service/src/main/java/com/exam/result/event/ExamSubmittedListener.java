package com.exam.result.event;

import com.exam.result.dto.ResultDtos.ExamSubmittedEvent;
import com.exam.result.model.ExamResult;
import com.exam.result.service.ResultService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Component;

/** Consumes exam-submitted, stores the result, and announces it on result-published. */
@Component
public class ExamSubmittedListener {

    public static final String RESULT_TOPIC = "result-published";
    private static final Logger log = LoggerFactory.getLogger(ExamSubmittedListener.class);

    private final ResultService service;
    private final ObjectMapper mapper;
    private final KafkaTemplate<String, String> kafka;

    public ExamSubmittedListener(ResultService service, ObjectMapper mapper, KafkaTemplate<String, String> kafka) {
        this.service = service;
        this.mapper = mapper;
        this.kafka = kafka;
    }

    @KafkaListener(topics = "exam-submitted")
    public void onSubmitted(String payload) {
        ExamSubmittedEvent event;
        try {
            event = mapper.readValue(payload, ExamSubmittedEvent.class);
        } catch (Exception e) {
            log.error("Dropping unreadable exam-submitted message: {}", e.getMessage());
            return;
        }
        ExamResult r = service.upsert(event);
        log.info("Stored result {} for attempt {} ({}/{})", r.getId(), r.getAttemptId(), r.getScore(), r.getTotalMarks());
        if (!r.isPendingReview()) {
            try {
                kafka.send(RESULT_TOPIC, String.valueOf(r.getStudentId()),
                        mapper.writeValueAsString(service.toPublished(r, event.studentEmail())));
            } catch (Exception e) {
                log.warn("Could not publish {}: {}", RESULT_TOPIC, e.getMessage());
            }
        }
    }
}
