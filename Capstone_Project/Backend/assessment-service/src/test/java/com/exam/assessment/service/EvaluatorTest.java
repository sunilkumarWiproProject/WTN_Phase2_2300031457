package com.exam.assessment.service;

import com.exam.assessment.client.ExamClient.QuestionItem;
import com.exam.assessment.model.Attempt;
import com.exam.assessment.model.AttemptAnswer;
import org.junit.jupiter.api.Test;

import java.util.ArrayList;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class EvaluatorTest {

    private static QuestionItem mcq(long id, String correct, int marks) {
        return new QuestionItem(id, id, "MCQ", "Q" + id, marks, "a", "b", "c", "d", correct, null, null, (int) id);
    }

    private static QuestionItem prog(long id, int marks) {
        return new QuestionItem(id, id, "PROGRAMMING", "Code " + id, marks, null, null, null, null, null, "1", "2", (int) id);
    }

    private static AttemptAnswer option(Attempt a, long qId, String opt) {
        AttemptAnswer ans = new AttemptAnswer();
        ans.setAttempt(a);
        ans.setExamQuestionId(qId);
        ans.setSelectedOption(opt);
        a.getAnswers().add(ans);
        return ans;
    }

    @Test
    void scoresCorrectMcqsAndTreatsMissingAsZero() {
        Attempt a = new Attempt();
        option(a, 1, "A");  // correct
        option(a, 2, "C");  // wrong
        // question 3 unanswered

        Evaluator.evaluate(a, List.of(mcq(1, "A", 2), mcq(2, "B", 2), mcq(3, "D", 2)));

        assertEquals(2, a.getScore());
        assertEquals(6, a.getTotalMarks());
        assertFalse(a.isPendingReview());
        assertEquals(3, a.getAnswers().size(), "a row is created for the unanswered question");
    }

    @Test
    void programmingAnswerWaitsForManualGrading() {
        Attempt a = new Attempt();
        option(a, 1, "A");
        AttemptAnswer code = new AttemptAnswer();
        code.setAttempt(a);
        code.setExamQuestionId(2L);
        code.setCodeAnswer("print(1)");
        a.getAnswers().add(code);

        Evaluator.evaluate(a, List.of(mcq(1, "A", 1), prog(2, 10)));

        assertEquals(1, a.getScore());
        assertEquals(11, a.getTotalMarks());
        assertTrue(a.isPendingReview());
        assertNull(code.getMarksAwarded());
    }

    @Test
    void emptyProgrammingAnswerGetsZeroAndIsNotPending() {
        Attempt a = new Attempt();

        Evaluator.evaluate(a, new ArrayList<>(List.of(prog(1, 5))));

        assertEquals(0, a.getScore());
        assertFalse(a.isPendingReview());
    }

    @Test
    void alreadyGradedProgrammingMarksAreKept() {
        Attempt a = new Attempt();
        AttemptAnswer code = new AttemptAnswer();
        code.setAttempt(a);
        code.setExamQuestionId(1L);
        code.setCodeAnswer("x");
        code.setMarksAwarded(7);
        a.getAnswers().add(code);

        Evaluator.evaluate(a, List.of(prog(1, 10)));

        assertEquals(7, a.getScore());
        assertFalse(a.isPendingReview());
    }

    @Test
    void sixtyQuestionExamCaseStudy() {
        Attempt a = new Attempt();
        List<QuestionItem> paper = new ArrayList<>();
        for (long i = 1; i <= 60; i++) {
            paper.add(mcq(i, "B", 1));
            if (i <= 45) {
                option(a, i, "B");   // 45 right
            } else if (i <= 55) {
                option(a, i, "A");   // 10 wrong
            }                        // 5 unanswered
        }

        Evaluator.evaluate(a, paper);

        assertEquals(45, a.getScore());
        assertEquals(60, a.getTotalMarks());
    }
}
