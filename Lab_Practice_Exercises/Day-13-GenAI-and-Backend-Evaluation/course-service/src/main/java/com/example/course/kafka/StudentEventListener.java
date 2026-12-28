package com.example.course.kafka;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

import com.example.course.model.StudentRegisteredEvent;

/** Receives student registrations so course enrolment can be prepared for the new student. */
@Component
public class StudentEventListener {

    private static final Logger log = LoggerFactory.getLogger(StudentEventListener.class);

    @KafkaListener(topics = "${app.kafka.student-topic}")
    public void onStudentRegistered(StudentRegisteredEvent event) {
        log.info("New student registered: id={}, name={} {}, email={}",
                event.studentId(), event.firstName(), event.lastName(), event.email());
    }
}
