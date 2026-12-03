package com.limasuite.backend.service;
import com.limasuite.backend.dto.request.LoginRequest;
import com.limasuite.backend.dto.response.JwtResponse;

public interface AuthService {
    JwtResponse login(LoginRequest request);
}
