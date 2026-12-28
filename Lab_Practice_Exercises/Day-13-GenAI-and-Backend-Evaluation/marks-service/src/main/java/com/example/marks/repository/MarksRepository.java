package com.example.marks.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.example.marks.model.Marks;

public interface MarksRepository extends JpaRepository<Marks, Long> {
    List<Marks> findByStudentId(Long studentId);

    boolean existsByStudentIdAndCourseId(Long studentId, Long courseId);
}
