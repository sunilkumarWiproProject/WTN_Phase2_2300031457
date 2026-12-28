package com.example.student.service;

import java.util.List;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.student.exception.DuplicateResourceException;
import com.example.student.exception.ResourceNotFoundException;
import com.example.student.model.Student;
import com.example.student.model.StudentRegisteredEvent;
import com.example.student.model.StudentRequest;
import com.example.student.repository.StudentRepository;

@Service
public class StudentService {

    private static final Logger log = LoggerFactory.getLogger(StudentService.class);

    private final StudentRepository repository;
    private final KafkaTemplate<String, Object> kafkaTemplate;
    private final String topic;

    public StudentService(StudentRepository repository,
                          KafkaTemplate<String, Object> kafkaTemplate,
                          @Value("${app.kafka.student-topic}") String topic) {
        this.repository = repository;
        this.kafkaTemplate = kafkaTemplate;
        this.topic = topic;
    }

    @Transactional
    public Student register(StudentRequest request) {
        if (repository.existsByEmail(request.email())) {
            throw new DuplicateResourceException("Email already registered: " + request.email());
        }
        Student student = new Student();
        student.setFirstName(request.firstName());
        student.setLastName(request.lastName());
        student.setEmail(request.email());
        Student saved = repository.save(student);

        publish(new StudentRegisteredEvent(saved.getId(), saved.getFirstName(), saved.getLastName(), saved.getEmail()));
        return saved;
    }

    @Transactional(readOnly = true)
    public List<Student> findAll() {
        return repository.findAll();
    }

    @Transactional(readOnly = true)
    public Student findById(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Student not found: " + id));
    }

    @Transactional
    public Student update(Long id, StudentRequest request) {
        Student student = findById(id);
        if (!student.getEmail().equals(request.email()) && repository.existsByEmail(request.email())) {
            throw new DuplicateResourceException("Email already registered: " + request.email());
        }
        student.setFirstName(request.firstName());
        student.setLastName(request.lastName());
        student.setEmail(request.email());
        return repository.save(student);
    }

    @Transactional
    public void delete(Long id) {
        repository.delete(findById(id));
    }

    /** Kafka outages must not fail registration, so errors are logged only. */
    private void publish(StudentRegisteredEvent event) {
        try {
            kafkaTemplate.send(topic, String.valueOf(event.studentId()), event)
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
