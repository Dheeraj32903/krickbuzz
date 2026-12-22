package com.krikbuzz.service;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.krikbuzz.dto.LoginRequest;
import com.krikbuzz.dto.LoginResponse;
import com.krikbuzz.dto.SignupRequest;
import com.krikbuzz.dto.UserResponse;
import com.krikbuzz.entity.User;
import com.krikbuzz.exception.ConflictException;
import com.krikbuzz.exception.ResourceNotFoundException;
import com.krikbuzz.exception.UnauthorizedException;
import com.krikbuzz.mapper.DtoMapper;
import com.krikbuzz.repository.UserRepository;
import com.krikbuzz.security.JwtUtil;
import com.krikbuzz.security.SecurityUtils;
import com.krikbuzz.security.UserPrincipal;
import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class AuthServiceImpl implements AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;
    private final DtoMapper dtoMapper;

    @Override
    @Transactional
    public LoginResponse signup(SignupRequest request) {
        String normalizedEmail = request.getEmail().trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new ConflictException("An account with this email already exists");
        }

        User saved = userRepository.save(User.builder()
                .name(request.getName().trim())
                .email(normalizedEmail)
                .passwordHash(passwordEncoder.encode(request.getPassword()))
                .role("FAN")
                .build());

        String token = jwtUtil.generateToken(toPrincipal(saved));
        return LoginResponse.builder()
                .token(token)
                .user(dtoMapper.toUserResponse(saved))
                .build();
    }

    @Override
    public LoginResponse login(LoginRequest request) {
        String normalizedEmail = request.getEmail().trim().toLowerCase();
        User user = userRepository.findByEmailIgnoreCase(normalizedEmail)
                .orElseThrow(() -> new UnauthorizedException("Invalid email or password"));

        if (!passwordEncoder.matches(request.getPassword(), user.getPasswordHash())) {
            throw new UnauthorizedException("Invalid email or password");
        }

        String token = jwtUtil.generateToken(toPrincipal(user));
        return LoginResponse.builder()
                .token(token)
                .user(dtoMapper.toUserResponse(user))
                .build();
    }

    @Override
    public UserResponse getCurrentUser() {
        Long userId = SecurityUtils.requireCurrentUserId();
        return dtoMapper.toUserResponse(getUserEntityById(userId));
    }

    @Override
    public User getUserEntityById(Long userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with ID: " + userId));
    }

    private UserPrincipal toPrincipal(User user) {
        return UserPrincipal.builder()
                .id(user.getId())
                .name(user.getName())
                .email(user.getEmail())
                .role(user.getRole())
                .password(user.getPasswordHash())
                .build();
    }
}
