package com.exam.gateway;

import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.junit.jupiter.api.Test;
import org.springframework.cloud.gateway.filter.GatewayFilterChain;
import org.springframework.http.HttpCookie;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.mock.http.server.reactive.MockServerHttpRequest;
import org.springframework.mock.web.server.MockServerWebExchange;
import org.springframework.web.server.ServerWebExchange;
import reactor.core.publisher.Mono;

import java.nio.charset.StandardCharsets;
import java.util.Date;
import java.util.concurrent.atomic.AtomicReference;

import static org.junit.jupiter.api.Assertions.*;

class JwtGatewayFilterTest {

    private static final String SECRET = "gateway-test-secret-at-least-32-characters";
    private final JwtGatewayFilter filter = new JwtGatewayFilter(SECRET);

    private static String token() {
        return Jwts.builder().subject("amy").claim("role", "STUDENT")
                .expiration(new Date(System.currentTimeMillis() + 60_000))
                .signWith(Keys.hmacShaKeyFor(SECRET.getBytes(StandardCharsets.UTF_8))).compact();
    }

    /** Runs the filter and returns the exchange that reached the downstream chain (null if blocked). */
    private ServerWebExchange run(MockServerWebExchange exchange) {
        AtomicReference<ServerWebExchange> passed = new AtomicReference<>();
        GatewayFilterChain chain = ex -> {
            passed.set(ex);
            return Mono.empty();
        };
        filter.filter(exchange, chain).block();
        return passed.get();
    }

    @Test
    void publicLoginPathPassesWithoutToken() {
        assertNotNull(run(MockServerWebExchange.from(MockServerHttpRequest.post("/api/auth/login"))));
    }

    @Test
    void missingTokenIs401() {
        var ex = MockServerWebExchange.from(MockServerHttpRequest.get("/api/exams"));
        assertNull(run(ex));
        assertEquals(HttpStatus.UNAUTHORIZED, ex.getResponse().getStatusCode());
    }

    @Test
    void invalidTokenIs401() {
        var ex = MockServerWebExchange.from(MockServerHttpRequest.get("/api/exams")
                .header(HttpHeaders.AUTHORIZATION, "Bearer abc.def.ghi"));
        assertNull(run(ex));
        assertEquals(HttpStatus.UNAUTHORIZED, ex.getResponse().getStatusCode());
    }

    @Test
    void tokenWithAppendedCharacterIs401() {
        // 48+ byte secret -> HS384 -> 64-char signature, where lenient decoding would ignore one extra char
        JwtGatewayFilter hs384 = new JwtGatewayFilter("a-secret-that-is-definitely-longer-than-48-bytes-for-hs384");
        String t = Jwts.builder().subject("amy").expiration(new Date(System.currentTimeMillis() + 60_000))
                .signWith(Keys.hmacShaKeyFor("a-secret-that-is-definitely-longer-than-48-bytes-for-hs384"
                        .getBytes(StandardCharsets.UTF_8))).compact();
        var ok = MockServerWebExchange.from(MockServerHttpRequest.get("/api/exams").header(HttpHeaders.AUTHORIZATION, "Bearer " + t));
        var bad = MockServerWebExchange.from(MockServerHttpRequest.get("/api/exams").header(HttpHeaders.AUTHORIZATION, "Bearer " + t + "x"));
        AtomicReference<ServerWebExchange> passed = new AtomicReference<>();
        GatewayFilterChain chain = ex -> { passed.set(ex); return Mono.empty(); };

        hs384.filter(ok, chain).block();
        assertNotNull(passed.getAndSet(null));
        hs384.filter(bad, chain).block();
        assertNull(passed.get());
        assertEquals(HttpStatus.UNAUTHORIZED, bad.getResponse().getStatusCode());
    }

    @Test
    void openApiDocsArePublicButApisAreNot() {
        assertNotNull(run(MockServerWebExchange.from(MockServerHttpRequest.get("/docs/auth-service"))));
        var api = MockServerWebExchange.from(MockServerHttpRequest.get("/api/docs/auth-service"));
        assertNull(run(api));
        assertEquals(HttpStatus.UNAUTHORIZED, api.getResponse().getStatusCode());
    }

    @Test
    void bearerHeaderIsAccepted() {
        var ex = MockServerWebExchange.from(MockServerHttpRequest.get("/api/exams")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token()));
        assertNotNull(run(ex));
    }

    @Test
    void httpOnlyCookieIsConvertedToBearerHeader() {
        String t = token();
        var ex = MockServerWebExchange.from(MockServerHttpRequest.get("/api/exams")
                .cookie(new HttpCookie("access_token", t)));

        ServerWebExchange downstream = run(ex);

        assertNotNull(downstream);
        assertEquals("Bearer " + t, downstream.getRequest().getHeaders().getFirst(HttpHeaders.AUTHORIZATION));
    }

    @Test
    void internalPathsAreHiddenEvenWithValidToken() {
        var ex = MockServerWebExchange.from(MockServerHttpRequest.get("/internal/exams/1/full")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token()));
        assertNull(run(ex));
        assertEquals(HttpStatus.NOT_FOUND, ex.getResponse().getStatusCode());
    }
}
