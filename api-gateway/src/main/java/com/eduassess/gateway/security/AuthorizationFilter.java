package com.eduassess.gateway.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.cloud.gateway.filter.GatewayFilterChain;
import org.springframework.cloud.gateway.filter.GlobalFilter;
import org.springframework.core.Ordered;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.server.reactive.ServerHttpRequest;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ServerWebExchange;
import org.springframework.web.util.UriUtils;
import reactor.core.publisher.Mono;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Locale;
import java.util.regex.Pattern;

@Component
public final class AuthorizationFilter implements GlobalFilter, Ordered {
    private static final Pattern EXAM_READ = Pattern.compile("^/exam-service/exams(?:/\\d+)?$");
    private static final Pattern QUESTION_READ = Pattern.compile("^/exam-service/(?:exams/\\d+/questions|questions/\\d+)$");
    private final SecretKey signingKey;

    public AuthorizationFilter(@Value("${JWT_SECRET}") String secret) {
        byte[] keyBytes = secret.getBytes(StandardCharsets.UTF_8);
        if (keyBytes.length < 32) {
            throw new IllegalArgumentException("JWT_SECRET must contain at least 32 bytes");
        }
        this.signingKey = Keys.hmacShaKeyFor(keyBytes);
    }

    @Override
    public int getOrder() {
        return Ordered.HIGHEST_PRECEDENCE;
    }

    @Override
    public Mono<Void> filter(ServerWebExchange exchange, GatewayFilterChain chain) {
        String path = exchange.getRequest().getURI().getPath();
        HttpMethod method = exchange.getRequest().getMethod();

        if (HttpMethod.OPTIONS.equals(method)) {
            return chain.filter(exchange);
        }

        if (path.startsWith("/exam-service/internal/")) {
            return reject(exchange, HttpStatus.NOT_FOUND, "Not found");
        }
        if (path.equals("/health") || path.equals("/actuator/health") || isPublicAuth(method, path)) {
            return chain.filter(exchange);
        }

        String authorization = exchange.getRequest().getHeaders().getFirst("Authorization");
        if (authorization == null || !authorization.startsWith("Bearer ")) {
            return reject(exchange, HttpStatus.UNAUTHORIZED, "Authentication required");
        }

        Claims claims;
        try {
            claims = Jwts.parser().verifyWith(signingKey).build()
                    .parseSignedClaims(authorization.substring(7)).getPayload();
        } catch (Exception exception) {
            return reject(exchange, HttpStatus.UNAUTHORIZED, "Invalid or expired token");
        }

        String email = claims.getSubject();
        String role = claims.get("role", String.class);
        if (email == null || role == null || !isAuthorized(method, path, email, role)) {
            return reject(exchange, HttpStatus.FORBIDDEN, "Insufficient permission");
        }

        ServerHttpRequest request = exchange.getRequest().mutate().headers(headers -> {
            headers.remove("X-Authenticated-Email");
            headers.remove("X-Authenticated-Role");
            headers.set("X-Authenticated-Email", email);
            headers.set("X-Authenticated-Role", role.toUpperCase(Locale.ROOT));
        }).build();
        return chain.filter(exchange.mutate().request(request).build());
    }

    private boolean isPublicAuth(HttpMethod method, String path) {
        return HttpMethod.POST.equals(method)
                && (path.equals("/auth-service/auth/login")
                || path.equals("/auth-service/auth/register"));
    }

    private boolean isAuthorized(HttpMethod method, String path, String email, String role) {
        boolean admin = "ADMIN".equalsIgnoreCase(role);
        boolean student = "STUDENT".equalsIgnoreCase(role);

        if (path.equals("/auth-service/auth/profile")) return true;
        if (path.startsWith("/auth-service/")) return admin;

        if (path.startsWith("/exam-service/")) {
            if (HttpMethod.GET.equals(method)
                    && (EXAM_READ.matcher(path).matches() || QUESTION_READ.matcher(path).matches())) return true;
            return admin;
        }

        if (path.startsWith("/submission-service/")) {
            if (HttpMethod.POST.equals(method) && path.equals("/submission-service/submissions")) return student;
            if (HttpMethod.GET.equals(method) && path.startsWith("/submission-service/submissions/student/")) {
                String requestedEmail = UriUtils.decode(
                        path.substring("/submission-service/submissions/student/".length()),
                        StandardCharsets.UTF_8);
                return admin || (student && email.equalsIgnoreCase(requestedEmail));
            }
            return admin;
        }

        if (path.startsWith("/evaluation-service/")) {
            if (HttpMethod.GET.equals(method) && path.startsWith("/evaluation-service/evaluations/student/")) {
                String requestedEmail = UriUtils.decode(
                        path.substring("/evaluation-service/evaluations/student/".length()),
                        StandardCharsets.UTF_8);
                return admin || (student && email.equalsIgnoreCase(requestedEmail));
            }
            return admin;
        }

        return admin;
    }

    private Mono<Void> reject(ServerWebExchange exchange, HttpStatus status, String message) {
        var response = exchange.getResponse();
        response.setStatusCode(status);
        response.getHeaders().setContentType(MediaType.APPLICATION_JSON);
        byte[] body = ("{\"message\":\"" + message + "\"}").getBytes(StandardCharsets.UTF_8);
        return response.writeWith(Mono.just(response.bufferFactory().wrap(body)));
    }
}