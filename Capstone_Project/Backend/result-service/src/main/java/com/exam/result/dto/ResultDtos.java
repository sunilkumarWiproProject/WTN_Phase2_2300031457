package com.exam.result.dto;

import com.exam.result.model.ExamResult;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

public final class ResultDtos {

    private ResultDtos() {
    }

    /** Incoming Kafka payload from assessment-service. */
    public record ExamSubmittedEvent(Long attemptId, Long examId, String examTitle, Long studentId,
                                     String studentName, String studentEmail, int score, int totalMarks,
                                     boolean pendingReview, String status, String submittedAt) {
    }

    public record ResultDto(Long id, Long attemptId, Long examId, String examTitle, Long studentId,
                            String studentName, int score, int totalMarks, double percentage, String grade,
                            boolean passed, boolean pendingReview, String status, LocalDateTime submittedAt,
                            Integer rank) {
        public static ResultDto from(ExamResult r, Integer rank) {
            return new ResultDto(r.getId(), r.getAttemptId(), r.getExamId(), r.getExamTitle(), r.getStudentId(),
                    r.getStudentName(), r.getScore(), r.getTotalMarks(), r.getPercentage(), r.getGrade(),
                    r.isPassed(), r.isPendingReview(), r.getStatus(), r.getSubmittedAt(), rank);
        }
    }

    public record ExamAnalytics(Long examId, String examTitle, int attempts, double averageScore,
                                double averagePercentage, int highestScore, int lowestScore,
                                double passPercentage, int pendingReview, Map<String, Integer> gradeDistribution) {
    }

    public record TrendPoint(Long examId, String examTitle, double percentage, String grade,
                             LocalDateTime submittedAt) {
    }

    public record StudentAnalytics(Long studentId, String studentName, int examsTaken, double averagePercentage,
                                   double bestPercentage, int passed, List<TrendPoint> trend) {
    }

    /** Outgoing Kafka payload consumed by notification-service. */
    public record ResultPublishedEvent(Long attemptId, Long examId, String examTitle, Long studentId,
                                       String studentName, String studentEmail, int score, int totalMarks,
                                       double percentage, String grade, boolean passed) {
    }
}
