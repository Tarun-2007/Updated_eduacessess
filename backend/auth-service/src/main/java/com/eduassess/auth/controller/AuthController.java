package com.eduassess.auth.controller;

import com.eduassess.auth.dto.LoginRequest;
import com.eduassess.auth.dto.LoginResponse;
import com.eduassess.auth.dto.RegisterRequest;
import com.eduassess.auth.entity.User;
import com.eduassess.auth.service.AuthService;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    // =========================
    // REGISTER
    // =========================
    @PostMapping("/register")
    public ResponseEntity<?> register(
            @RequestBody RegisterRequest request) {

        try {

            User user = authService.register(request);

            return ResponseEntity
                    .status(HttpStatus.CREATED)
                    .body(user);

        } catch (RuntimeException e) {

            return ResponseEntity
                    .badRequest()
                    .body(e.getMessage());
        }
    }

    // =========================
    // LOGIN
    // =========================
    @PostMapping("/login")
    public ResponseEntity<?> login(
            @RequestBody LoginRequest request) {

        try {

            LoginResponse response =
                    authService.login(request);

            return ResponseEntity.ok(response);

        } catch (RuntimeException e) {

            return ResponseEntity
                    .status(HttpStatus.UNAUTHORIZED)
                    .body(e.getMessage());
        }
    }

@GetMapping("/profile")
public ResponseEntity<?> profile(
        org.springframework.security.core.Authentication authentication) {

    if (authentication == null) {
        return ResponseEntity
                .status(HttpStatus.UNAUTHORIZED)
                .body("Unauthorized");
    }

    return ResponseEntity.ok(
            java.util.Map.of(
                    "message", "JWT authentication successful",
                    "email", authentication.getName(),
                    "authorities", authentication.getAuthorities()
            )
    );

}
}