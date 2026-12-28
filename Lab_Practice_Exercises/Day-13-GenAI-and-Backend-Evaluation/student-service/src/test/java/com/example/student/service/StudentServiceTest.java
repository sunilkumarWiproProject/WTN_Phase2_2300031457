package com.example.student.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Optional;
import java.util.concurrent.CompletableFuture;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.kafka.core.KafkaTemplate;

import com.example.student.exception.DuplicateResourceException;
import com.example.student.exception.ResourceNotFoundException;
import com.example.student.model.Student;
import com.example.student.model.StudentRegisteredEvent;
import com.example.student.model.StudentRequest;
import com.example.student.repository.StudentRepository;

@ExtendWith(MockitoExtension.class)
class StudentServiceTest {

    @Mock
    private StudentRepository repository;
    @Mock
    private KafkaTemplate<String, Object> kafkaTemplate;

    private StudentService service;

    @BeforeEach
    void setUp() {
        service = new StudentService(repository, kafkaTemplate, "student-registered");
    }

    @Test
    void registerSavesStudentAndPublishesEvent() {
        StudentRequest request = new StudentRequest("Asha", "Rao", "asha@example.com");
        when(repository.existsByEmail("asha@example.com")).thenReturn(false);
        when(repository.save(any(Student.class))).thenAnswer(inv -> {
            Student s = inv.getArgument(0);
            s.setId(1L);
            return s;
        });
        when(kafkaTemplate.send(eq("student-registered"), eq("1"), any(StudentRegisteredEvent.class)))
                .thenReturn(new CompletableFuture<>());

        Student result = service.register(request);

        assertThat(result.getId()).isEqualTo(1L);
        verify(kafkaTemplate).send(eq("student-registered"), eq("1"), any(StudentRegisteredEvent.class));
    }

    @Test
    void registerRejectsDuplicateEmail() {
        when(repository.existsByEmail("asha@example.com")).thenReturn(true);

        assertThatThrownBy(() -> service.register(new StudentRequest("Asha", "Rao", "asha@example.com")))
                .isInstanceOf(DuplicateResourceException.class);
        verify(repository, never()).save(any());
    }

    @Test
    void registerSucceedsWhenKafkaIsDown() {
        when(repository.existsByEmail(any())).thenReturn(false);
        when(repository.save(any(Student.class))).thenAnswer(inv -> {
            Student s = inv.getArgument(0);
            s.setId(2L);
            return s;
        });
        when(kafkaTemplate.send(any(String.class), any(String.class), any()))
                .thenThrow(new RuntimeException("broker down"));

        Student result = service.register(new StudentRequest("Ravi", "K", "ravi@example.com"));

        assertThat(result.getId()).isEqualTo(2L);
    }

    @Test
    void findByIdThrowsWhenMissing() {
        when(repository.findById(99L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.findById(99L)).isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void deleteRemovesExistingStudent() {
        Student s = new Student();
        s.setId(5L);
        when(repository.findById(5L)).thenReturn(Optional.of(s));

        service.delete(5L);

        verify(repository).delete(s);
    }
}
