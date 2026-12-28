package com.example.course.service;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.course.exception.DuplicateResourceException;
import com.example.course.exception.ResourceNotFoundException;
import com.example.course.model.Course;
import com.example.course.model.CourseRequest;
import com.example.course.repository.CourseRepository;

@Service
public class CourseService {

    private final CourseRepository repository;

    public CourseService(CourseRepository repository) {
        this.repository = repository;
    }

    @Transactional
    public Course create(CourseRequest request) {
        if (repository.existsByCode(request.code())) {
            throw new DuplicateResourceException("Course code already exists: " + request.code());
        }
        Course course = new Course();
        apply(course, request);
        return repository.save(course);
    }

    @Transactional(readOnly = true)
    public List<Course> findAll() {
        return repository.findAll();
    }

    @Transactional(readOnly = true)
    public Course findById(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Course not found: " + id));
    }

    @Transactional
    public Course update(Long id, CourseRequest request) {
        Course course = findById(id);
        if (!course.getCode().equals(request.code()) && repository.existsByCode(request.code())) {
            throw new DuplicateResourceException("Course code already exists: " + request.code());
        }
        apply(course, request);
        return repository.save(course);
    }

    @Transactional
    public void delete(Long id) {
        repository.delete(findById(id));
    }

    private void apply(Course course, CourseRequest request) {
        course.setCode(request.code());
        course.setTitle(request.title());
        course.setCredits(request.credits());
    }
}
