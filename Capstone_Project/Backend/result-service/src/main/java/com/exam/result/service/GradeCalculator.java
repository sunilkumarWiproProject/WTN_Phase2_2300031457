package com.exam.result.service;

public final class GradeCalculator {

    private GradeCalculator() {
    }

    public static double percentage(int score, int total) {
        if (total <= 0) {
            return 0;
        }
        return Math.round(score * 10000.0 / total) / 100.0;
    }

    public static String grade(double percentage) {
        if (percentage >= 90) return "A+";
        if (percentage >= 80) return "A";
        if (percentage >= 70) return "B";
        if (percentage >= 60) return "C";
        if (percentage >= 50) return "D";
        if (percentage >= 40) return "E";
        return "F";
    }
}
