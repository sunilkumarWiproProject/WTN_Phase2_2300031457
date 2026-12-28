package com.example.course.model;

public record StudentRegisteredEvent(Long studentId, String firstName, String lastName, String email) {
}
