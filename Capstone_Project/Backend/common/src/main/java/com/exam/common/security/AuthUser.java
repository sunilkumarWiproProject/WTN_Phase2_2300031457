package com.exam.common.security;

/**
 * Authenticated caller extracted from the JWT.
 * {@code mustChangePassword} is true when the account still uses a default password; such a token
 * is accepted only for viewing the profile, changing the password and logging out.
 */
public record AuthUser(Long userId, String username, String email, String role, boolean mustChangePassword) {

    public AuthUser(Long userId, String username, String email, String role) {
        this(userId, username, email, role, false);
    }
}
