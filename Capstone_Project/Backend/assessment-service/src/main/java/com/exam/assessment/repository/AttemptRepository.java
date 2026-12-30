package com.exam.assessment.repository;

import com.exam.assessment.model.Attempt;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface AttemptRepository extends JpaRepository<Attempt, Long> {
    Optional<Attempt> findByExamIdAndStudentId(Long examId, Long studentId);
    List<Attempt> findByStudentIdOrderByStartedAtDesc(Long studentId);
    List<Attempt> findByExamIdOrderByStudentNameAsc(Long examId);
    List<Attempt> findByStatusAndDeadlineBefore(Attempt.Status status, LocalDateTime time);
}
