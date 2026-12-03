package com.limasuite.backend.controller;

import com.limasuite.backend.dto.request.LoginRequest;
import com.limasuite.backend.dto.response.ApiResponse;
import com.limasuite.backend.dto.response.JwtResponse;
import com.limasuite.backend.service.AuthService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {
    private final AuthService authService;

    @PostMapping("/login")
    public ResponseEntity<ApiResponse<JwtResponse>> login(@Valid @RequestBody LoginRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Inicio de sesión exitoso", authService.login(request)));
    }
}
