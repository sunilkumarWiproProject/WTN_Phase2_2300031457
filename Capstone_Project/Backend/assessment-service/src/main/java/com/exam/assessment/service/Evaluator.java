package com.exam.assessment.service;

import com.exam.assessment.client.ExamClient.QuestionItem;
import com.exam.assessment.model.Attempt;
import com.exam.assessment.model.AttemptAnswer;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Automatic evaluation. MCQs are scored immediately. Programming answers are left
 * ungraded (marksAwarded = null) until faculty review them, unless they are empty.
 */
public final class Evaluator {

    private Evaluator() {
    }

    public static void evaluate(Attempt attempt, List<QuestionItem> questions) {
        Map<Long, AttemptAnswer> byQuestion = new HashMap<>();
        attempt.getAnswers().forEach(a -> byQuestion.put(a.getExamQuestionId(), a));

        int score = 0;
        int total = 0;
        boolean pending = false;

        for (QuestionItem q : questions) {
            AttemptAnswer a = byQuestion.get(q.id());
            if (a == null) {
                a = new AttemptAnswer();
                a.setAttempt(attempt);
                a.setExamQuestionId(q.id());
                attempt.getAnswers().add(a);
            }
            a.setQuestionType(q.type());
            a.setQuestionText(q.text());
            a.setMaxMarks(q.marks());
            a.setCorrectOption(q.correctOption());
            total += q.marks();

            if ("MCQ".equals(q.type())) {
                boolean correct = q.correctOption() != null && q.correctOption().equals(a.getSelectedOption());
                a.setMarksAwarded(correct ? q.marks() : 0);
            } else if (a.getCodeAnswer() == null || a.getCodeAnswer().isBlank()) {
                a.setMarksAwarded(0);
            } else if (a.getMarksAwarded() == null) {
                pending = true;
            }
            if (a.getMarksAwarded() != null) {
                score += a.getMarksAwarded();
            }
        }
        attempt.setScore(score);
        attempt.setTotalMarks(total);
        attempt.setPendingReview(pending);
    }
}
