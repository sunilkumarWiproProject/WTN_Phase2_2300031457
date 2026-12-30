package com.exam.auth.controller;

import com.exam.auth.dto.AuthDtos.*;
import com.exam.auth.service.AuthService;
import com.exam.common.security.CurrentUser;
import com.exam.common.security.JwtUtil;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    public static final String AUTH_COOKIE = "access_token";

    private final AuthService service;
    private final JwtUtil jwt;
    private final boolean secureCookie;

    public AuthController(AuthService service, JwtUtil jwt, @Value("${app.cookie.secure:false}") boolean secureCookie) {
        this.service = service;
        this.jwt = jwt;
        this.secureCookie = secureCookie;
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public UserDto register(@Valid @RequestBody RegisterRequest request) {
        return service.register(request);
    }

    /**
     * Returns the JWT in the body (for Postman / API clients) and also as an HttpOnly cookie,
     * which is what the browser app uses: JavaScript can never read it, so XSS cannot steal it.
     */
    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@Valid @RequestBody LoginRequest request) {
        AuthResponse body = service.login(request);
        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, authCookie(body.token(), jwt.getExpirationMs() / 1000).toString())
                .body(body);
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout() {
        return ResponseEntity.noContent().header(HttpHeaders.SET_COOKIE, authCookie("", 0).toString()).build();
    }

    private ResponseCookie authCookie(String value, long maxAgeSeconds) {
        return ResponseCookie.from(AUTH_COOKIE, value)
                .httpOnly(true)
                .secure(secureCookie)
                .sameSite("Strict")
                .path("/")
                .maxAge(maxAgeSeconds)
                .build();
    }

    @GetMapping("/me")
    public UserDto me() {
        return service.get(CurrentUser.get().userId());
    }

    /** Change own password. Returns a new token and replaces the cookie (the forced-change flag is cleared). */
    @PutMapping("/me/password")
    public ResponseEntity<AuthResponse> changePassword(@Valid @RequestBody ChangePasswordRequest request) {
        AuthResponse body = service.changePassword(CurrentUser.get().userId(), request);
        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, authCookie(body.token(), jwt.getExpirationMs() / 1000).toString())
                .body(body);
    }

    @PostMapping("/users")
    @PreAuthorize("hasRole('ADMIN')")
    @ResponseStatus(HttpStatus.CREATED)
    public UserDto createUser(@Valid @RequestBody CreateUserRequest request) {
        return service.createUser(request);
    }

    @GetMapping("/users")
    @PreAuthorize("hasRole('ADMIN')")
    public List<UserDto> users() {
        return service.all();
    }

    /** Faculty registrations waiting for a decision, oldest first. */
    @GetMapping("/users/pending")
    @PreAuthorize("hasRole('ADMIN')")
    public List<UserDto> pending() {
        return service.pending();
    }

    @PutMapping("/users/{id}/approve")
    @PreAuthorize("hasRole('ADMIN')")
    public UserDto approve(@PathVariable Long id) {
        return service.approve(id, CurrentUser.get().username());
    }

    @PutMapping("/users/{id}/reject")
    @PreAuthorize("hasRole('ADMIN')")
    public UserDto reject(@PathVariable Long id) {
        return service.reject(id, CurrentUser.get().username());
    }
}
