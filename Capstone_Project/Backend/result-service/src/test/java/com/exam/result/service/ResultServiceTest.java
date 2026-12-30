package com.exam.result.service;

import com.exam.result.dto.ResultDtos.*;
import com.exam.result.model.ExamResult;
import com.exam.result.repository.ResultRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ResultServiceTest {

    @Mock ResultRepository repo;
    ResultService service;

    @BeforeEach
    void setUp() {
        service = new ResultService(repo, 40);
    }

    private static ExamSubmittedEvent event(long attempt, int score, int total, boolean pending) {
        return new ExamSubmittedEvent(attempt, 1L, "Java Final", 10L, "stu", "stu@x.com", score, total, pending,
                "SUBMITTED", "2026-12-29T10:30:00");
    }

    private static ExamResult result(long student, String name, int score, int total, String grade, boolean passed) {
        ExamResult r = new ExamResult();
        r.setAttemptId(student);
        r.setExamId(1L);
        r.setExamTitle("Java Final");
        r.setStudentId(student);
        r.setStudentName(name);
        r.setScore(score);
        r.setTotalMarks(total);
        r.setPercentage(GradeCalculator.percentage(score, total));
        r.setGrade(grade);
        r.setPassed(passed);
        return r;
    }

    @Test
    void gradeBoundaries() {
        assertEquals("A+", GradeCalculator.grade(90));
        assertEquals("A", GradeCalculator.grade(89.99));
        assertEquals("B", GradeCalculator.grade(70));
        assertEquals("E", GradeCalculator.grade(40));
        assertEquals("F", GradeCalculator.grade(39.99));
    }

    @Test
    void percentageHandlesZeroTotal() {
        assertEquals(0, GradeCalculator.percentage(5, 0));
        assertEquals(75.0, GradeCalculator.percentage(45, 60));
        assertEquals(33.33, GradeCalculator.percentage(1, 3));
    }

    @Test
    void upsertComputesPercentageGradeAndPass() {
        when(repo.findByAttemptId(1L)).thenReturn(Optional.empty());
        when(repo.save(any(ExamResult.class))).thenAnswer(i -> i.getArgument(0));

        ExamResult r = service.upsert(event(1, 45, 60, false));

        assertEquals(75.0, r.getPercentage());
        assertEquals("B", r.getGrade());
        assertTrue(r.isPassed());
    }

    @Test
    void upsertIsIdempotentAndUpdatesExistingRow() {
        ExamResult existing = result(10, "stu", 20, 60, "F", false);
        existing.setAttemptId(1L);
        when(repo.findByAttemptId(1L)).thenReturn(Optional.of(existing));
        when(repo.save(any(ExamResult.class))).thenAnswer(i -> i.getArgument(0));

        ExamResult r = service.upsert(event(1, 50, 60, false));

        assertSame(existing, r);
        assertEquals("A", r.getGrade());
        assertTrue(r.isPassed());
    }

    @Test
    void belowPassMarkFails() {
        when(repo.findByAttemptId(2L)).thenReturn(Optional.empty());
        when(repo.save(any(ExamResult.class))).thenAnswer(i -> i.getArgument(0));

        ExamResult r = service.upsert(event(2, 23, 60, false));

        assertFalse(r.isPassed());
        assertEquals("F", r.getGrade());
    }

    @Test
    void examResultsAreRankedWithTies() {
        when(repo.findByExamIdOrderByScoreDescStudentNameAsc(1L)).thenReturn(List.of(
                result(1, "amy", 55, 60, "A+", true),
                result(2, "ben", 50, 60, "A", true),
                result(3, "cat", 50, 60, "A", true),
                result(4, "dan", 20, 60, "F", false)));

        List<ResultDto> ranked = service.forExam(1L);

        assertEquals(List.of(1, 2, 2, 4), ranked.stream().map(ResultDto::rank).toList());
    }

    @Test
    void examAnalytics() {
        when(repo.findByExamIdOrderByScoreDescStudentNameAsc(1L)).thenReturn(List.of(
                result(1, "amy", 54, 60, "A+", true),
                result(2, "ben", 48, 60, "A", true),
                result(3, "dan", 18, 60, "F", false)));

        ExamAnalytics a = service.examAnalytics(1L);

        assertEquals(3, a.attempts());
        assertEquals(40.0, a.averageScore());
        assertEquals(54, a.highestScore());
        assertEquals(18, a.lowestScore());
        assertEquals(66.67, a.passPercentage());
        assertEquals(1, a.gradeDistribution().get("A+"));
        assertEquals(1, a.gradeDistribution().get("F"));
        assertEquals(0, a.gradeDistribution().get("C"));
    }

    @Test
    void analyticsForExamWithoutResultsIs404() {
        when(repo.findByExamIdOrderByScoreDescStudentNameAsc(9L)).thenReturn(List.of());

        var ex = assertThrows(ResponseStatusException.class, () -> service.examAnalytics(9L));

        assertEquals(404, ex.getStatusCode().value());
    }

    @Test
    void studentWithNoResultsGetsEmptyAnalytics() {
        when(repo.findByStudentIdOrderBySubmittedAtDesc(5L)).thenReturn(List.of());

        StudentAnalytics a = service.studentAnalytics(5L);

        assertEquals(0, a.examsTaken());
        assertTrue(a.trend().isEmpty());
    }
}
