package com.krikbuzz.service;

import com.krikbuzz.dto.LoginRequest;
import com.krikbuzz.dto.LoginResponse;
import com.krikbuzz.dto.SignupRequest;
import com.krikbuzz.dto.UserResponse;
import com.krikbuzz.entity.User;

public interface AuthService {
    LoginResponse signup(SignupRequest request);
    LoginResponse login(LoginRequest request);
    UserResponse getCurrentUser();
    User getUserEntityById(Long userId);
}
