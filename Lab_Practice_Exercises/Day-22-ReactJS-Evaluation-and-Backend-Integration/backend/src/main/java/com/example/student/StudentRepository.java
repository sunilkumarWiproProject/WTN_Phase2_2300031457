package com.example.student;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface StudentRepository extends JpaRepository<Student, Long> {
    List<Student> findByNameContainingIgnoreCaseOrEmailContainingIgnoreCaseOrCourseContainingIgnoreCase(
            String name, String email, String course);

    boolean existsByEmail(String email);

    boolean existsByEmailAndIdNot(String email, Long id);
}
