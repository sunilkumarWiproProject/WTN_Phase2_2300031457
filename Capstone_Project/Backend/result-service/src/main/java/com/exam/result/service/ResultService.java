package com.exam.result.service;

import com.exam.result.dto.ResultDtos.*;
import com.exam.result.model.ExamResult;
import com.exam.result.repository.ResultRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.*;

@Service
public class ResultService {

    private static final List<String> GRADES = List.of("A+", "A", "B", "C", "D", "E", "F");

    private final ResultRepository results;
    private final double passPercentage;

    public ResultService(ResultRepository results, @Value("${app.result.pass-percentage:40}") double passPercentage) {
        this.results = results;
        this.passPercentage = passPercentage;
    }

    /** Creates or updates the result for an attempt. Safe to call repeatedly with the same event. */
    public ExamResult upsert(ExamSubmittedEvent e) {
        ExamResult r = results.findByAttemptId(e.attemptId()).orElseGet(ExamResult::new);
        r.setAttemptId(e.attemptId());
        r.setExamId(e.examId());
        r.setExamTitle(e.examTitle());
        r.setStudentId(e.studentId());
        r.setStudentName(e.studentName());
        r.setScore(e.score());
        r.setTotalMarks(e.totalMarks());
        double pct = GradeCalculator.percentage(e.score(), e.totalMarks());
        r.setPercentage(pct);
        r.setGrade(GradeCalculator.grade(pct));
        r.setPassed(pct >= passPercentage);
        r.setPendingReview(e.pendingReview());
        r.setStatus(e.status());
        r.setSubmittedAt(e.submittedAt() == null ? null : LocalDateTime.parse(e.submittedAt()));
        r.setUpdatedAt(LocalDateTime.now());
        return results.save(r);
    }

    public ResultPublishedEvent toPublished(ExamResult r, String email) {
        return new ResultPublishedEvent(r.getAttemptId(), r.getExamId(), r.getExamTitle(), r.getStudentId(),
                r.getStudentName(), email, r.getScore(), r.getTotalMarks(), r.getPercentage(), r.getGrade(),
                r.isPassed());
    }

    public List<ResultDto> forStudent(Long studentId) {
        return results.findByStudentIdOrderBySubmittedAtDesc(studentId).stream()
                .map(r -> ResultDto.from(r, null)).toList();
    }

    /** Results of one exam, ranked by score (equal scores share a rank). */
    public List<ResultDto> forExam(Long examId) {
        List<ExamResult> list = results.findByExamIdOrderByScoreDescStudentNameAsc(examId);
        List<ResultDto> out = new ArrayList<>();
        int rank = 0;
        Integer lastScore = null;
        for (int i = 0; i < list.size(); i++) {
            ExamResult r = list.get(i);
            if (lastScore == null || r.getScore() != lastScore) {
                rank = i + 1;
                lastScore = r.getScore();
            }
            out.add(ResultDto.from(r, rank));
        }
        return out;
    }

    public ExamAnalytics examAnalytics(Long examId) {
        List<ExamResult> list = results.findByExamIdOrderByScoreDescStudentNameAsc(examId);
        if (list.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "No results for this exam yet");
        }
        Map<String, Integer> dist = new LinkedHashMap<>();
        GRADES.forEach(g -> dist.put(g, 0));
        list.forEach(r -> dist.merge(r.getGrade(), 1, Integer::sum));
        double avgScore = list.stream().mapToInt(ExamResult::getScore).average().orElse(0);
        double avgPct = list.stream().mapToDouble(ExamResult::getPercentage).average().orElse(0);
        long passed = list.stream().filter(ExamResult::isPassed).count();
        return new ExamAnalytics(examId, list.get(0).getExamTitle(), list.size(), round(avgScore), round(avgPct),
                list.get(0).getScore(), list.get(list.size() - 1).getScore(),
                round(passed * 100.0 / list.size()), (int) list.stream().filter(ExamResult::isPendingReview).count(),
                dist);
    }

    public StudentAnalytics studentAnalytics(Long studentId) {
        List<ExamResult> list = results.findByStudentIdOrderBySubmittedAtDesc(studentId);
        if (list.isEmpty()) {
            return new StudentAnalytics(studentId, null, 0, 0, 0, 0, List.of());
        }
        List<TrendPoint> trend = list.stream()
                .sorted(Comparator.comparing(ExamResult::getSubmittedAt, Comparator.nullsFirst(Comparator.naturalOrder())))
                .map(r -> new TrendPoint(r.getExamId(), r.getExamTitle(), r.getPercentage(), r.getGrade(),
                        r.getSubmittedAt())).toList();
        return new StudentAnalytics(studentId, list.get(0).getStudentName(), list.size(),
                round(list.stream().mapToDouble(ExamResult::getPercentage).average().orElse(0)),
                list.stream().mapToDouble(ExamResult::getPercentage).max().orElse(0),
                (int) list.stream().filter(ExamResult::isPassed).count(), trend);
    }

    private static double round(double v) {
        return Math.round(v * 100.0) / 100.0;
    }
}
