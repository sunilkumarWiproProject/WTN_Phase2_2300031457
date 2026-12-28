package com.example.student.model;

public record StudentRegisteredEvent(Long studentId, String firstName, String lastName, String email) {
}
