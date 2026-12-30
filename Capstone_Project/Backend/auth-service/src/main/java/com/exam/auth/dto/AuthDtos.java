package com.exam.auth.dto;

import com.exam.auth.model.Role;
import com.exam.auth.model.User;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.LocalDateTime;

public final class AuthDtos {

    private AuthDtos() {
    }

    /**
     * Public self-registration. {@code role} may be STUDENT (default, active immediately) or
     * FACULTY (created as PENDING until an administrator approves it). ADMIN is refused.
     */
    public record RegisterRequest(
            @NotBlank @Size(min = 3, max = 50) @Pattern(regexp = "^[A-Za-z0-9._-]+$", message = "letters, digits, . _ - only") String username,
            @NotBlank @Email String email,
            @NotBlank @Size(min = 8, max = 100, message = "must be at least 8 characters") String password,
            @NotBlank @Size(max = 100) String fullName,
            Role role) {
    }

    public record CreateUserRequest(
            @NotBlank @Size(min = 3, max = 50) @Pattern(regexp = "^[A-Za-z0-9._-]+$") String username,
            @NotBlank @Email String email,
            @NotBlank @Size(min = 8, max = 100) String password,
            @NotBlank @Size(max = 100) String fullName,
            @NotNull Role role) {
    }

    public record LoginRequest(@NotBlank String username, @NotBlank String password) {
    }

    public record AuthResponse(String token, Long userId, String username, String fullName, String role,
                               boolean mustChangePassword) {
    }

    public record ChangePasswordRequest(
            @NotBlank String currentPassword,
            @NotBlank @Size(min = 8, max = 100, message = "must be at least 8 characters")
            @Pattern(regexp = "^(?=.*[A-Za-z])(?=.*\\d).+$", message = "must contain a letter and a digit") String newPassword) {
    }

    public record UserDto(Long id, String username, String email, String fullName, String role, String status,
                          LocalDateTime createdAt, String reviewedBy, LocalDateTime reviewedAt,
                          boolean mustChangePassword, LocalDateTime passwordChangedAt) {
        public static UserDto from(User u) {
            return new UserDto(u.getId(), u.getUsername(), u.getEmail(), u.getFullName(), u.getRole().name(),
                    u.getStatus().name(), u.getCreatedAt(), u.getReviewedBy(), u.getReviewedAt(),
                    u.isMustChangePassword(), u.getPasswordChangedAt());
        }
    }
}
