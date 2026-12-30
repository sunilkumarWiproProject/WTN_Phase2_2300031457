package com.exam.common.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.List;

/**
 * Authenticates requests either with a Bearer JWT (user calls) or with the shared
 * X-Internal-Key header (service-to-service calls on /internal/**).
 */
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    public static final String INTERNAL_KEY_HEADER = "X-Internal-Key";

    private final JwtUtil jwtUtil;
    private final String internalKey;

    public JwtAuthenticationFilter(JwtUtil jwtUtil, String internalKey) {
        this.jwtUtil = jwtUtil;
        this.internalKey = internalKey;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        String path = request.getRequestURI();
        if (path.startsWith("/internal/")) {
            String key = request.getHeader(INTERNAL_KEY_HEADER);
            if (key != null && key.equals(internalKey)) {
                SecurityContextHolder.getContext().setAuthentication(new UsernamePasswordAuthenticationToken(
                        "internal-service", null, List.of(new SimpleGrantedAuthority("ROLE_SERVICE"))));
            }
        } else {
            String header = request.getHeader("Authorization");
            if (header != null && header.startsWith("Bearer ")) {
                AuthUser user = jwtUtil.validate(header.substring(7)).orElse(null);
                if (user != null) {
                    // A token issued for an account with a default password only allows changing it.
                    if (user.mustChangePassword() && !PASSWORD_CHANGE_ALLOWED.contains(path)) {
                        response.setStatus(HttpServletResponse.SC_FORBIDDEN);
                        response.setContentType("application/json");
                        response.getWriter().write("{\"status\":403,\"code\":\"PASSWORD_CHANGE_REQUIRED\","
                                + "\"message\":\"You must change your password before continuing.\"}");
                        return;
                    }
                    var auth = new UsernamePasswordAuthenticationToken(user, null,
                            List.of(new SimpleGrantedAuthority("ROLE_" + user.role())));
                    SecurityContextHolder.getContext().setAuthentication(auth);
                }
            }
        }
        chain.doFilter(request, response);
    }

    /** Endpoints a user with a pending forced password change may still call. */
    static final java.util.Set<String> PASSWORD_CHANGE_ALLOWED =
            java.util.Set.of("/api/auth/me", "/api/auth/me/password", "/api/auth/logout");
}
