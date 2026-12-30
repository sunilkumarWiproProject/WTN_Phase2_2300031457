package com.exam.common.security;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class JwtUtilTest {

    private static final String SECRET = "unit-test-secret-that-is-at-least-32-chars-long";

    @Test
    void tokenRoundTripKeepsClaims() {
        JwtUtil jwt = new JwtUtil(SECRET, 60_000);
        String token = jwt.generateToken(7L, "alice", "alice@x.com", "FACULTY");

        AuthUser user = jwt.validate(token).orElseThrow();

        assertEquals(7L, user.userId());
        assertEquals("alice", user.username());
        assertEquals("alice@x.com", user.email());
        assertEquals("FACULTY", user.role());
    }

    @Test
    void tamperedTokenIsRejected() {
        JwtUtil jwt = new JwtUtil(SECRET, 60_000);
        String token = jwt.generateToken(1L, "bob", "b@x.com", "STUDENT");

        assertTrue(jwt.validate(token + "x").isEmpty());
    }

    @Test
    void tokenSignedWithAnotherSecretIsRejected() {
        String token = new JwtUtil("another-secret-that-is-also-32-chars-long!!", 60_000)
                .generateToken(1L, "bob", "b@x.com", "STUDENT");

        assertTrue(new JwtUtil(SECRET, 60_000).validate(token).isEmpty());
    }

    @Test
    void expiredTokenIsRejected() {
        JwtUtil jwt = new JwtUtil(SECRET, -1000);
        String token = jwt.generateToken(1L, "bob", "b@x.com", "STUDENT");

        assertTrue(jwt.validate(token).isEmpty());
    }

    /** A 48+ byte secret selects HS384, whose 64-char signature has no spare bits; appending a char must still fail. */
    @Test
    void extraCharacterAppendedToHs384TokenIsRejected() {
        JwtUtil jwt = new JwtUtil("a-secret-that-is-definitely-longer-than-48-bytes-for-hs384", 60_000);
        String token = jwt.generateToken(1L, "bob", "b@x.com", "STUDENT");

        assertTrue(jwt.validate(token).isPresent());
        assertTrue(jwt.validate(token + "x").isEmpty());
        assertTrue(jwt.validate(token + "A").isEmpty());
        assertTrue(jwt.validate(token + "=").isEmpty());
        assertTrue(jwt.validate(" " + token).isEmpty());
    }

    @Test
    void passwordChangeFlagRoundTrips() {
        JwtUtil jwt = new JwtUtil(SECRET, 60_000);

        assertTrue(jwt.validate(jwt.generateToken(1L, "admin", "a@x.com", "ADMIN", true)).orElseThrow().mustChangePassword());
        assertFalse(jwt.validate(jwt.generateToken(1L, "admin", "a@x.com", "ADMIN", false)).orElseThrow().mustChangePassword());
        assertFalse(jwt.validate(jwt.generateToken(1L, "admin", "a@x.com", "ADMIN")).orElseThrow().mustChangePassword());
    }

    @Test
    void garbageIsRejected() {
        assertTrue(new JwtUtil(SECRET, 60_000).validate("not-a-jwt").isEmpty());
    }
}
