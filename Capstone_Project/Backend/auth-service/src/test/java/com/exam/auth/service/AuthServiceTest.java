package com.exam.auth.service;

import com.exam.auth.dto.AuthDtos.*;
import com.exam.auth.event.UserEventPublisher;
import com.exam.auth.model.AccountStatus;
import com.exam.auth.model.Role;
import com.exam.auth.model.User;
import com.exam.auth.repository.UserRepository;
import com.exam.common.security.JwtUtil;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.server.ResponseStatusException;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @Mock UserRepository users;
    @Mock UserEventPublisher events;

    final PasswordEncoder encoder = new BCryptPasswordEncoder();
    final JwtUtil jwt = new JwtUtil("unit-test-secret-that-is-at-least-32-chars-long", 60_000);
    AuthService service;

    @BeforeEach
    void setUp() {
        service = new AuthService(users, encoder, jwt, events);
    }

    private void saveAssignsId(long id) {
        when(users.save(any(User.class))).thenAnswer(i -> {
            User u = i.getArgument(0);
            if (u.getId() == null) u.setId(id);
            return u;
        });
    }

    private User existing(long id, Role role, AccountStatus status) {
        User u = new User();
        u.setId(id);
        u.setUsername("u" + id);
        u.setEmail("u" + id + "@x.com");
        u.setFullName("User " + id);
        u.setRole(role);
        u.setStatus(status);
        u.setPasswordHash(encoder.encode("Secret@123"));
        return u;
    }

    @Test
    void studentRegistrationIsActiveWithHashedPasswordAndPublishesEvent() {
        saveAssignsId(1);

        UserDto dto = service.register(new RegisterRequest("amy", "amy@x.com", "Secret@123", "Amy", null));

        assertEquals("STUDENT", dto.role());
        assertEquals("ACTIVE", dto.status());
        ArgumentCaptor<User> saved = ArgumentCaptor.forClass(User.class);
        verify(users).save(saved.capture());
        assertNotEquals("Secret@123", saved.getValue().getPasswordHash());
        assertTrue(encoder.matches("Secret@123", saved.getValue().getPasswordHash()));
        verify(events).publishRegistered(eq(1L), eq("amy"), eq("amy@x.com"), eq("Amy"), eq("STUDENT"), eq("ACTIVE"));
    }

    @Test
    void facultyRegistrationIsPendingUntilApproved() {
        saveAssignsId(2);

        UserDto dto = service.register(new RegisterRequest("prof", "prof@x.com", "Secret@123", "Prof", Role.FACULTY));

        assertEquals("FACULTY", dto.role());
        assertEquals("PENDING", dto.status());
        verify(events).publishRegistered(eq(2L), eq("prof"), any(), any(), eq("FACULTY"), eq("PENDING"));
    }

    @Test
    void adminCannotBeSelfRegistered() {
        var ex = assertThrows(ResponseStatusException.class,
                () -> service.register(new RegisterRequest("evil", "e@x.com", "Secret@123", "E", Role.ADMIN)));

        assertEquals(400, ex.getStatusCode().value());
        verify(users, never()).save(any());
    }

    @Test
    void duplicateUsernameIsConflict() {
        when(users.existsByUsername("amy")).thenReturn(true);

        var ex = assertThrows(ResponseStatusException.class,
                () -> service.register(new RegisterRequest("amy", "a@x.com", "Secret@123", "Amy", null)));

        assertEquals(409, ex.getStatusCode().value());
        verify(users, never()).save(any());
    }

    @Test
    void duplicateEmailIsConflict() {
        when(users.existsByUsername("new")).thenReturn(false);
        when(users.existsByEmail("a@x.com")).thenReturn(true);

        assertThrows(ResponseStatusException.class,
                () -> service.register(new RegisterRequest("new", "a@x.com", "Secret@123", "N", null)));
    }

    @Test
    void adminCreatedFacultyIsActiveImmediately() {
        saveAssignsId(3);

        UserDto dto = service.createUser(new CreateUserRequest("prof", "p@x.com", "Secret@123", "Prof", Role.FACULTY));

        assertEquals("FACULTY", dto.role());
        assertEquals("ACTIVE", dto.status());
    }

    @Test
    void loginReturnsTokenContainingRole() {
        when(users.findByUsername("u3")).thenReturn(Optional.of(existing(3, Role.FACULTY, AccountStatus.ACTIVE)));

        AuthResponse r = service.login(new LoginRequest("u3", "Secret@123"));

        assertEquals("FACULTY", r.role());
        var parsed = jwt.validate(r.token()).orElseThrow();
        assertEquals(3L, parsed.userId());
        assertEquals("FACULTY", parsed.role());
    }

    @Test
    void pendingFacultyCannotLogInAndGetsClearMessage() {
        when(users.findByUsername("u4")).thenReturn(Optional.of(existing(4, Role.FACULTY, AccountStatus.PENDING)));

        var ex = assertThrows(ResponseStatusException.class, () -> service.login(new LoginRequest("u4", "Secret@123")));

        assertEquals(403, ex.getStatusCode().value());
        assertTrue(ex.getReason().contains("awaiting administrator approval"));
    }

    @Test
    void rejectedFacultyCannotLogIn() {
        when(users.findByUsername("u5")).thenReturn(Optional.of(existing(5, Role.FACULTY, AccountStatus.REJECTED)));

        var ex = assertThrows(ResponseStatusException.class, () -> service.login(new LoginRequest("u5", "Secret@123")));

        assertEquals(403, ex.getStatusCode().value());
    }

    @Test
    void wrongPasswordOnPendingAccountRevealsNothingAboutStatus() {
        when(users.findByUsername("u6")).thenReturn(Optional.of(existing(6, Role.FACULTY, AccountStatus.PENDING)));

        var ex = assertThrows(ResponseStatusException.class, () -> service.login(new LoginRequest("u6", "wrong")));

        assertEquals(401, ex.getStatusCode().value());
        assertEquals("Invalid username or password", ex.getReason());
    }

    @Test
    void approveActivatesAccountRecordsReviewerAndPublishesEvent() {
        User u = existing(7, Role.FACULTY, AccountStatus.PENDING);
        when(users.findById(7L)).thenReturn(Optional.of(u));
        saveAssignsId(7);

        UserDto dto = service.approve(7L, "admin");

        assertEquals("ACTIVE", dto.status());
        assertEquals("admin", dto.reviewedBy());
        assertNotNull(dto.reviewedAt());
        verify(events).publishStatusChanged(eq(7L), anyString(), anyString(), anyString(), eq("FACULTY"), eq("ACTIVE"), eq("admin"));
    }

    @Test
    void rejectThenApproveLaterIsAllowed() {
        User u = existing(8, Role.FACULTY, AccountStatus.PENDING);
        when(users.findById(8L)).thenReturn(Optional.of(u));
        saveAssignsId(8);

        assertEquals("REJECTED", service.reject(8L, "admin").status());
        assertEquals("ACTIVE", service.approve(8L, "admin").status());
    }

    @Test
    void reviewingAnActiveAccountIsConflict() {
        when(users.findById(9L)).thenReturn(Optional.of(existing(9, Role.STUDENT, AccountStatus.ACTIVE)));

        var ex = assertThrows(ResponseStatusException.class, () -> service.reject(9L, "admin"));

        assertEquals(409, ex.getStatusCode().value());
        verify(events, never()).publishStatusChanged(any(), any(), any(), any(), any(), any(), any());
    }

    @Test
    void loginOfAccountWithDefaultPasswordIssuesRestrictedToken() {
        User admin = existing(1, Role.ADMIN, AccountStatus.ACTIVE);
        admin.setMustChangePassword(true);
        when(users.findByUsername("u1")).thenReturn(Optional.of(admin));

        AuthResponse r = service.login(new LoginRequest("u1", "Secret@123"));

        assertTrue(r.mustChangePassword());
        assertTrue(jwt.validate(r.token()).orElseThrow().mustChangePassword());
    }

    @Test
    void changePasswordUpdatesHashClearsFlagAndIssuesNormalToken() {
        User admin = existing(1, Role.ADMIN, AccountStatus.ACTIVE);
        admin.setMustChangePassword(true);
        when(users.findById(1L)).thenReturn(Optional.of(admin));
        saveAssignsId(1);

        AuthResponse r = service.changePassword(1L, new ChangePasswordRequest("Secret@123", "Brand-New-Pass1"));

        assertFalse(r.mustChangePassword());
        assertFalse(jwt.validate(r.token()).orElseThrow().mustChangePassword());
        assertTrue(encoder.matches("Brand-New-Pass1", admin.getPasswordHash()));
        assertFalse(encoder.matches("Secret@123", admin.getPasswordHash()));
        assertNotNull(admin.getPasswordChangedAt());
    }

    @Test
    void wrongCurrentPasswordIs400NotUnauthorized() {
        when(users.findById(2L)).thenReturn(Optional.of(existing(2, Role.STUDENT, AccountStatus.ACTIVE)));

        var ex = assertThrows(ResponseStatusException.class,
                () -> service.changePassword(2L, new ChangePasswordRequest("wrong", "Brand-New-Pass1")));

        assertEquals(400, ex.getStatusCode().value());
        assertEquals("Current password is incorrect", ex.getReason());
        verify(users, never()).save(any());
    }

    @Test
    void newPasswordMustDifferFromCurrentAndUsername() {
        when(users.findById(3L)).thenReturn(Optional.of(existing(3, Role.STUDENT, AccountStatus.ACTIVE)));

        assertThrows(ResponseStatusException.class,
                () -> service.changePassword(3L, new ChangePasswordRequest("Secret@123", "Secret@123")));
        // existing(3) has username "u3"; a password equal to the username is refused
        User u = existing(4, Role.STUDENT, AccountStatus.ACTIVE);
        u.setUsername("student2026");
        when(users.findById(4L)).thenReturn(Optional.of(u));
        assertThrows(ResponseStatusException.class,
                () -> service.changePassword(4L, new ChangePasswordRequest("Secret@123", "Student2026")));
        verify(users, never()).save(any());
    }

    @Test
    void unknownUserGetsSameUnauthorizedAnswer() {
        when(users.findByUsername("ghost")).thenReturn(Optional.empty());

        var ex = assertThrows(ResponseStatusException.class, () -> service.login(new LoginRequest("ghost", "x")));

        assertEquals(401, ex.getStatusCode().value());
        assertEquals("Invalid username or password", ex.getReason());
    }
}
