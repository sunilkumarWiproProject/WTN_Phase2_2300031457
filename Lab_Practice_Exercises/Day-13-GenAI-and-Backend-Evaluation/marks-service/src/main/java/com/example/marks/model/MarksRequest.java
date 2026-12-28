package com.example.marks.model;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;

public record MarksRequest(
        @NotNull Long studentId,
        @NotNull Long courseId,
        @DecimalMin("0.0") @DecimalMax("100.0") double score) {
}
