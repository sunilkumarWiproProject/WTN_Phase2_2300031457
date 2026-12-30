package com.exam.question.repository;

import com.exam.question.model.Question;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface QuestionRepository extends JpaRepository<Question, Long> {

    @Query("select q from Question q where (:subject is null or q.subject = :subject) "
            + "and (:type is null or q.type = :type) "
            + "and (:difficulty is null or q.difficulty = :difficulty) order by q.id desc")
    List<Question> search(@Param("subject") String subject, @Param("type") Question.Type type,
                          @Param("difficulty") Question.Difficulty difficulty);

    @Query("select distinct q.subject from Question q order by q.subject")
    List<String> findSubjects();
}
