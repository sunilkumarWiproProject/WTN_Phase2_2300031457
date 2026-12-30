package com.exam.auth.service;

import com.exam.auth.dto.AuthDtos.*;
import com.exam.auth.event.UserEventPublisher;
import com.exam.auth.model.AccountStatus;
import com.exam.auth.model.Role;
import com.exam.auth.model.User;
import com.exam.auth.repository.UserRepository;
import com.exam.common.security.JwtUtil;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class AuthService {

    private final UserRepository users;
    private final PasswordEncoder encoder;
    private final JwtUtil jwt;
    private final UserEventPublisher events;

    public AuthService(UserRepository users, PasswordEncoder encoder, JwtUtil jwt, UserEventPublisher events) {
        this.users = users;
        this.encoder = encoder;
        this.jwt = jwt;
        this.events = events;
    }

    /** Public registration: students are active immediately, faculty wait for an administrator. */
    public UserDto register(RegisterRequest r) {
        Role role = r.role() == null ? Role.STUDENT : r.role();
        if (role == Role.ADMIN) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Administrator accounts cannot be self-registered");
        }
        AccountStatus status = role == Role.FACULTY ? AccountStatus.PENDING : AccountStatus.ACTIVE;
        return create(r.username(), r.email(), r.password(), r.fullName(), role, status);
    }

    /** Admin-only creation of faculty/admin/student accounts; always active. */
    public UserDto createUser(CreateUserRequest r) {
        return create(r.username(), r.email(), r.password(), r.fullName(), r.role(), AccountStatus.ACTIVE);
    }

    private UserDto create(String username, String email, String password, String fullName, Role role, AccountStatus status) {
        if (users.existsByUsername(username)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Username already taken");
        }
        if (users.existsByEmail(email)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Email already registered");
        }
        User u = new User();
        u.setUsername(username);
        u.setEmail(email);
        u.setFullName(fullName);
        u.setRole(role);
        u.setStatus(status);
        u.setPasswordHash(encoder.encode(password));
        u = users.save(u);
        events.publishRegistered(u.getId(), u.getUsername(), u.getEmail(), u.getFullName(), role.name(), status.name());
        return UserDto.from(u);
    }

    public AuthResponse login(LoginRequest r) {
        // Credentials are checked first, so the account status is never revealed to someone without the password.
        User u = users.findByUsername(r.username())
                .filter(x -> encoder.matches(r.password(), x.getPasswordHash()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid username or password"));
        if (u.getStatus() == AccountStatus.PENDING) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Your faculty account is awaiting administrator approval. You can sign in once it is approved.");
        }
        if (u.getStatus() == AccountStatus.REJECTED) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Your faculty registration was not approved. Please contact the administrator.");
        }
        return issue(u);
    }

    /**
     * Changes the caller's password. 400 (not 401) for a wrong current password, so the browser
     * session is not treated as expired. Returns a fresh token without the forced-change flag.
     */
    public AuthResponse changePassword(Long userId, ChangePasswordRequest r) {
        User u = find(userId);
        if (!encoder.matches(r.currentPassword(), u.getPasswordHash())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Current password is incorrect");
        }
        if (encoder.matches(r.newPassword(), u.getPasswordHash())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "The new password must be different from the current one");
        }
        if (r.newPassword().equalsIgnoreCase(u.getUsername())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "The password must not be the same as the username");
        }
        u.setPasswordHash(encoder.encode(r.newPassword()));
        u.setMustChangePassword(false);
        u.setPasswordChangedAt(LocalDateTime.now());
        return issue(users.save(u));
    }

    private AuthResponse issue(User u) {
        String token = jwt.generateToken(u.getId(), u.getUsername(), u.getEmail(), u.getRole().name(), u.isMustChangePassword());
        return new AuthResponse(token, u.getId(), u.getUsername(), u.getFullName(), u.getRole().name(), u.isMustChangePassword());
    }

    public UserDto get(Long id) {
        return UserDto.from(find(id));
    }

    public List<UserDto> all() {
        return users.findAll().stream().map(UserDto::from).toList();
    }

    public List<UserDto> pending() {
        return users.findByStatusOrderByCreatedAtAsc(AccountStatus.PENDING).stream().map(UserDto::from).toList();
    }

    /** Approve a pending (or previously rejected) faculty registration. */
    public UserDto approve(Long id, String admin) {
        return review(id, admin, AccountStatus.ACTIVE);
    }

    public UserDto reject(Long id, String admin) {
        return review(id, admin, AccountStatus.REJECTED);
    }

    private UserDto review(Long id, String admin, AccountStatus decision) {
        User u = find(id);
        if (u.getStatus() == AccountStatus.ACTIVE) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This account is already active");
        }
        if (u.getStatus() == decision) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This registration is already " + decision.name().toLowerCase());
        }
        u.setStatus(decision);
        u.setReviewedBy(admin);
        u.setReviewedAt(LocalDateTime.now());
        u = users.save(u);
        events.publishStatusChanged(u.getId(), u.getUsername(), u.getEmail(), u.getFullName(), u.getRole().name(),
                decision.name(), admin);
        return UserDto.from(u);
    }

    private User find(Long id) {
        return users.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
    }
}
