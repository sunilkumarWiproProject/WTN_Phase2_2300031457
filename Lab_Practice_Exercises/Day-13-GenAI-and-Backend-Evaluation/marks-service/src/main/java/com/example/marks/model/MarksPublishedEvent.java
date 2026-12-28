package com.example.marks.model;

public record MarksPublishedEvent(Long marksId, Long studentId, Long courseId, double score, String grade) {
}
