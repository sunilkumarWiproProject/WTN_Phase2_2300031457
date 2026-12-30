package com.exam.result.repository;

import com.exam.result.model.ExamResult;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ResultRepository extends JpaRepository<ExamResult, Long> {
    Optional<ExamResult> findByAttemptId(Long attemptId);
    List<ExamResult> findByStudentIdOrderBySubmittedAtDesc(Long studentId);
    List<ExamResult> findByExamIdOrderByScoreDescStudentNameAsc(Long examId);
}
