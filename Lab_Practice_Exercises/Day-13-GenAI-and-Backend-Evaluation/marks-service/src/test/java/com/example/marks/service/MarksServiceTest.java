package com.example.marks.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.concurrent.CompletableFuture;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.kafka.core.KafkaTemplate;

import com.example.marks.client.CourseClient;
import com.example.marks.client.RemoteEntity;
import com.example.marks.client.StudentClient;
import com.example.marks.exception.DuplicateResourceException;
import com.example.marks.exception.ResourceNotFoundException;
import com.example.marks.exception.ServiceUnavailableException;
import com.example.marks.model.Marks;
import com.example.marks.model.MarksPublishedEvent;
import com.example.marks.model.MarksRequest;
import com.example.marks.repository.MarksRepository;

@ExtendWith(MockitoExtension.class)
class MarksServiceTest {

    @Mock
    private MarksRepository repository;
    @Mock
    private StudentClient studentClient;
    @Mock
    private CourseClient courseClient;
    @Mock
    private KafkaTemplate<String, Object> kafkaTemplate;

    private MarksService service;

    @BeforeEach
    void setUp() {
        service = new MarksService(repository, studentClient, courseClient, kafkaTemplate, "marks-published");
    }

    @Test
    void createComputesGradeSavesAndPublishes() {
        when(studentClient.getStudent(1L)).thenReturn(new RemoteEntity(1L));
        when(courseClient.getCourse(2L)).thenReturn(new RemoteEntity(2L));
        when(repository.existsByStudentIdAndCourseId(1L, 2L)).thenReturn(false);
        when(repository.save(any(Marks.class))).thenAnswer(inv -> {
            Marks m = inv.getArgument(0);
            m.setId(10L);
            return m;
        });
        when(kafkaTemplate.send(eq("marks-published"), eq("1"), any(MarksPublishedEvent.class)))
                .thenReturn(new CompletableFuture<>());

        Marks result = service.create(new MarksRequest(1L, 2L, 85.5));

        assertThat(result.getGrade()).isEqualTo("B");
        assertThat(result.getId()).isEqualTo(10L);
        verify(kafkaTemplate).send(eq("marks-published"), eq("1"), any(MarksPublishedEvent.class));
    }

    @Test
    void createFailsWhenStudentDoesNotExist() {
        when(studentClient.getStudent(1L)).thenThrow(new ResourceNotFoundException("student"));

        assertThatThrownBy(() -> service.create(new MarksRequest(1L, 2L, 70)))
                .isInstanceOf(ResourceNotFoundException.class);
        verify(repository, never()).save(any());
    }

    @Test
    void createFailsWhenCourseServiceIsDown() {
        when(studentClient.getStudent(1L)).thenReturn(new RemoteEntity(1L));
        when(courseClient.getCourse(2L)).thenThrow(new ServiceUnavailableException("down", null));

        assertThatThrownBy(() -> service.create(new MarksRequest(1L, 2L, 70)))
                .isInstanceOf(ServiceUnavailableException.class);
        verify(repository, never()).save(any());
    }

    @Test
    void createRejectsDuplicate() {
        when(studentClient.getStudent(1L)).thenReturn(new RemoteEntity(1L));
        when(courseClient.getCourse(2L)).thenReturn(new RemoteEntity(2L));
        when(repository.existsByStudentIdAndCourseId(1L, 2L)).thenReturn(true);

        assertThatThrownBy(() -> service.create(new MarksRequest(1L, 2L, 70)))
                .isInstanceOf(DuplicateResourceException.class);
    }

    @Test
    void gradeBoundaries() {
        assertThat(MarksService.gradeFor(90)).isEqualTo("A");
        assertThat(MarksService.gradeFor(89.9)).isEqualTo("B");
        assertThat(MarksService.gradeFor(70)).isEqualTo("C");
        assertThat(MarksService.gradeFor(60)).isEqualTo("D");
        assertThat(MarksService.gradeFor(59.9)).isEqualTo("F");
    }
}
