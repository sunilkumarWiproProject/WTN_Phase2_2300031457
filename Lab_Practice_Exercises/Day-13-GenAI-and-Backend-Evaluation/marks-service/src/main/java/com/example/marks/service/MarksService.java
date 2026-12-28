package com.example.marks.service;

import java.util.List;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.marks.client.CourseClient;
import com.example.marks.client.StudentClient;
import com.example.marks.exception.DuplicateResourceException;
import com.example.marks.exception.ResourceNotFoundException;
import com.example.marks.model.Marks;
import com.example.marks.model.MarksPublishedEvent;
import com.example.marks.model.MarksRequest;
import com.example.marks.repository.MarksRepository;

@Service
public class MarksService {

    private static final Logger log = LoggerFactory.getLogger(MarksService.class);

    private final MarksRepository repository;
    private final StudentClient studentClient;
    private final CourseClient courseClient;
    private final KafkaTemplate<String, Object> kafkaTemplate;
    private final String topic;

    public MarksService(MarksRepository repository,
                        StudentClient studentClient,
                        CourseClient courseClient,
                        KafkaTemplate<String, Object> kafkaTemplate,
                        @Value("${app.kafka.marks-topic}") String topic) {
        this.repository = repository;
        this.studentClient = studentClient;
        this.courseClient = courseClient;
        this.kafkaTemplate = kafkaTemplate;
        this.topic = topic;
    }

    @Transactional
    public Marks create(MarksRequest request) {
        // Throws ResourceNotFoundException / ServiceUnavailableException via the Feign fallbacks.
        studentClient.getStudent(request.studentId());
        courseClient.getCourse(request.courseId());

        if (repository.existsByStudentIdAndCourseId(request.studentId(), request.courseId())) {
            throw new DuplicateResourceException("Marks already recorded for student "
                    + request.studentId() + " in course " + request.courseId());
        }
        Marks marks = new Marks();
        marks.setStudentId(request.studentId());
        marks.setCourseId(request.courseId());
        marks.setScore(request.score());
        marks.setGrade(gradeFor(request.score()));
        Marks saved = repository.save(marks);
        publish(saved);
        return saved;
    }

    @Transactional(readOnly = true)
    public List<Marks> findAll() {
        return repository.findAll();
    }

    @Transactional(readOnly = true)
    public List<Marks> findByStudent(Long studentId) {
        return repository.findByStudentId(studentId);
    }

    @Transactional(readOnly = true)
    public Marks findById(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Marks not found: " + id));
    }

    @Transactional
    public Marks updateScore(Long id, double score) {
        Marks marks = findById(id);
        marks.setScore(score);
        marks.setGrade(gradeFor(score));
        Marks saved = repository.save(marks);
        publish(saved);
        return saved;
    }

    @Transactional
    public void delete(Long id) {
        repository.delete(findById(id));
    }

    public static String gradeFor(double score) {
        if (score >= 90) return "A";
        if (score >= 80) return "B";
        if (score >= 70) return "C";
        if (score >= 60) return "D";
        return "F";
    }

    private void publish(Marks m) {
        MarksPublishedEvent event = new MarksPublishedEvent(
                m.getId(), m.getStudentId(), m.getCourseId(), m.getScore(), m.getGrade());
        try {
            kafkaTemplate.send(topic, String.valueOf(m.getStudentId()), event)
                    .whenComplete((r, ex) -> {
                        if (ex != null) {
                            log.warn("Failed to publish {}: {}", event, ex.getMessage());
                        }
                    });
        } catch (Exception ex) {
            log.warn("Failed to publish {}: {}", event, ex.getMessage());
        }
    }
}
