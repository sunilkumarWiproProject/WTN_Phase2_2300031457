package com.exam.common.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Base64;
import java.util.Date;
import java.util.Optional;

@Component
public class JwtUtil {

    private final SecretKey key;
    private final long expirationMs;

    public JwtUtil(@Value("${app.jwt.secret}") String secret,
                   @Value("${app.jwt.expiration-ms:3600000}") long expirationMs) {
        this.key = Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
        this.expirationMs = expirationMs;
    }

    /** Claim set when the account must change its (default) password before doing anything else. */
    public static final String PASSWORD_CHANGE_CLAIM = "pwc";

    public String generateToken(Long userId, String username, String email, String role) {
        return generateToken(userId, username, email, role, false);
    }

    public String generateToken(Long userId, String username, String email, String role, boolean mustChangePassword) {
        Date now = new Date();
        var builder = Jwts.builder()
                .subject(username)
                .claim("uid", userId)
                .claim("email", email)
                .claim("role", role);
        if (mustChangePassword) {
            builder.claim(PASSWORD_CHANGE_CLAIM, true);
        }
        return builder
                .issuedAt(now)
                .expiration(new Date(now.getTime() + expirationMs))
                .signWith(key)
                .compact();
    }

    /** Returns the user if the token is valid and not expired, otherwise empty. */
    public Optional<AuthUser> validate(String token) {
        if (!isCanonical(token)) {
            return Optional.empty();
        }
        try {
            Claims c = Jwts.parser().verifyWith(key).build().parseSignedClaims(token).getPayload();
            Number uid = c.get("uid", Number.class);
            return Optional.of(new AuthUser(uid == null ? null : uid.longValue(), c.getSubject(),
                    c.get("email", String.class), c.get("role", String.class),
                    Boolean.TRUE.equals(c.get(PASSWORD_CHANGE_CLAIM, Boolean.class))));
        } catch (JwtException | IllegalArgumentException e) {
            return Optional.empty();
        }
    }

    public long getExpirationMs() {
        return expirationMs;
    }

    /**
     * JJWT decodes Base64 leniently, so "token + 'x'" can decode to the same signature bytes.
     * That is not a forgery (the signed content is unchanged), but a modified token must never
     * be accepted, so we require each part to be canonical, unpadded Base64url.
     */
    static boolean isCanonical(String token) {
        if (token == null) {
            return false;
        }
        String[] parts = token.split("\\.", -1);
        if (parts.length != 3) {
            return false;
        }
        Base64.Decoder dec = Base64.getUrlDecoder();
        Base64.Encoder enc = Base64.getUrlEncoder().withoutPadding();
        try {
            for (String p : parts) {
                if (p.isEmpty() || !enc.encodeToString(dec.decode(p)).equals(p)) {
                    return false;
                }
            }
            return true;
        } catch (IllegalArgumentException e) {
            return false;
        }
    }
}
