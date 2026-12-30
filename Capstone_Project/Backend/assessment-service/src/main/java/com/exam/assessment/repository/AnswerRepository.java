package com.exam.assessment.repository;

import com.exam.assessment.model.AttemptAnswer;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface AnswerRepository extends JpaRepository<AttemptAnswer, Long> {
    Optional<AttemptAnswer> findByAttemptIdAndExamQuestionId(Long attemptId, Long examQuestionId);
}
