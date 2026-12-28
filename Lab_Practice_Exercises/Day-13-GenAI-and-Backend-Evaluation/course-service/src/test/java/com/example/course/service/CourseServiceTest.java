package com.example.course.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.example.course.exception.DuplicateResourceException;
import com.example.course.exception.ResourceNotFoundException;
import com.example.course.model.Course;
import com.example.course.model.CourseRequest;
import com.example.course.repository.CourseRepository;

@ExtendWith(MockitoExtension.class)
class CourseServiceTest {

    @Mock
    private CourseRepository repository;

    @InjectMocks
    private CourseService service;

    @Test
    void createSavesNewCourse() {
        when(repository.existsByCode("CS101")).thenReturn(false);
        when(repository.save(any(Course.class))).thenAnswer(inv -> inv.getArgument(0));

        Course c = service.create(new CourseRequest("CS101", "Intro to CS", 4));

        assertThat(c.getCode()).isEqualTo("CS101");
        assertThat(c.getCredits()).isEqualTo(4);
    }

    @Test
    void createRejectsDuplicateCode() {
        when(repository.existsByCode("CS101")).thenReturn(true);

        assertThatThrownBy(() -> service.create(new CourseRequest("CS101", "Intro", 3)))
                .isInstanceOf(DuplicateResourceException.class);
        verify(repository, never()).save(any());
    }

    @Test
    void findByIdThrowsWhenMissing() {
        when(repository.findById(7L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.findById(7L)).isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void updateChangesFields() {
        Course existing = new Course();
        existing.setId(1L);
        existing.setCode("CS101");
        when(repository.findById(1L)).thenReturn(Optional.of(existing));
        when(repository.save(any(Course.class))).thenAnswer(inv -> inv.getArgument(0));

        Course updated = service.update(1L, new CourseRequest("CS101", "Renamed", 5));

        assertThat(updated.getTitle()).isEqualTo("Renamed");
        assertThat(updated.getCredits()).isEqualTo(5);
    }
}
