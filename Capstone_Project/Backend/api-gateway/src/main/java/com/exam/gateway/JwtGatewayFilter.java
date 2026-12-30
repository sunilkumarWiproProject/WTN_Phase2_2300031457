package com.exam.gateway;

import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.cloud.gateway.filter.GatewayFilterChain;
import org.springframework.cloud.gateway.filter.GlobalFilter;
import org.springframework.core.Ordered;
import org.springframework.http.HttpCookie;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ServerWebExchange;
import reactor.core.publisher.Mono;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Base64;
import java.util.List;

/**
 * Edge authentication.
 * - Browser clients send the JWT in the HttpOnly "access_token" cookie.
 * - API clients (Postman, other services) send "Authorization: Bearer ...".
 * The token is verified here and always forwarded downstream as a Bearer header.
 * Downstream services verify it again, so the gateway is not the only line of defence.
 */
@Component
public class JwtGatewayFilter implements GlobalFilter, Ordered {

    static final String AUTH_COOKIE = "access_token";
    private static final List<String> PUBLIC_PATHS =
            List.of("/api/auth/login", "/api/auth/register", "/api/auth/logout");

    private final SecretKey key;

    public JwtGatewayFilter(@Value("${app.jwt.secret}") String secret) {
        this.key = Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
    }

    @Override
    public Mono<Void> filter(ServerWebExchange exchange, GatewayFilterChain chain) {
        String path = exchange.getRequest().getURI().getPath();
        if (path.startsWith("/internal/")) {
            // service-to-service endpoints are never exposed to the outside world
            exchange.getResponse().setStatusCode(HttpStatus.NOT_FOUND);
            return exchange.getResponse().setComplete();
        }
        if (HttpMethod.OPTIONS.equals(exchange.getRequest().getMethod()) || PUBLIC_PATHS.contains(path)
                || path.startsWith("/docs/")) {   // OpenAPI specs for Swagger UI: descriptions only, no data
            return chain.filter(exchange);
        }
        String token = extractToken(exchange);
        if (token == null) {
            return unauthorized(exchange);
        }
        if (!isCanonical(token)) {
            return unauthorized(exchange);
        }
        try {
            Jwts.parser().verifyWith(key).build().parseSignedClaims(token);
        } catch (JwtException | IllegalArgumentException e) {
            return unauthorized(exchange);
        }
        ServerWebExchange forwarded = exchange.mutate()
                .request(r -> r.headers(h -> h.set(HttpHeaders.AUTHORIZATION, "Bearer " + token)))
                .build();
        return chain.filter(forwarded);
    }

    static String extractToken(ServerWebExchange exchange) {
        String header = exchange.getRequest().getHeaders().getFirst(HttpHeaders.AUTHORIZATION);
        if (header != null && header.startsWith("Bearer ")) {
            return header.substring(7);
        }
        HttpCookie cookie = exchange.getRequest().getCookies().getFirst(AUTH_COOKIE);
        if (cookie != null && !cookie.getValue().isBlank()) {
            return cookie.getValue();
        }
        return null;
    }

    /** Rejects tokens that are not canonical unpadded Base64url (JJWT's decoder is lenient). */
    static boolean isCanonical(String token) {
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

    private Mono<Void> unauthorized(ServerWebExchange exchange) {
        exchange.getResponse().setStatusCode(HttpStatus.UNAUTHORIZED);
        return exchange.getResponse().setComplete();
    }

    @Override
    public int getOrder() {
        return -1;
    }
}
