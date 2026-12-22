package com.fintrack.auth;

import com.fintrack.auth.dto.AuthResponse;
import com.fintrack.auth.dto.LoginRequest;
import com.fintrack.auth.dto.RegisterRequest;
import com.fintrack.common.exception.AppException;
import com.fintrack.common.security.JwtService;
import com.fintrack.common.security.UserStatus;
import com.fintrack.user.User;
import com.fintrack.user.UserService;
import com.fintrack.user.dto.UserResponse;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
public class AuthService {

    private final UserService userService;
    private final JwtService jwtService;
    private final PasswordEncoder passwordEncoder;
    private final String dummyHash;

    public AuthService(UserService userService, JwtService jwtService, PasswordEncoder passwordEncoder) {
        this.userService = userService;
        this.jwtService = jwtService;
        this.passwordEncoder = passwordEncoder;
        this.dummyHash = passwordEncoder.encode("mat-khau-gia");
    }

    public AuthResponse register(RegisterRequest request) {
        return issue(userService.create(request.email(), request.password(), request.fullName()));
    }

    /** Không gắn @Transactional ở đây, lý do ở ARCHITECTURE.md mục 8.1. */
    public AuthResponse login(LoginRequest request) {
        User user = userService.findByEmail(request.email())
                .filter(found -> found.getStatus() != UserStatus.DELETED)
                .orElse(null);
        // Email không tồn tại vẫn so khớp một lần, để thời gian phản hồi không lộ email nào đã đăng ký.
        String hash = user == null ? dummyHash : user.getPasswordHash();
        if (!passwordEncoder.matches(request.password(), hash) || user == null) {
            throw new AppException(HttpStatus.UNAUTHORIZED, "BAD_CREDENTIALS", "Email hoặc mật khẩu chưa đúng");
        }
        if (user.getStatus() == UserStatus.LOCKED) {
            throw new AppException(HttpStatus.FORBIDDEN, "ACCOUNT_LOCKED", "Tài khoản đã bị khóa");
        }
        return issue(user);
    }

    private AuthResponse issue(User user) {
        String token = jwtService.issue(user.getId(), user.getRole(), user.getTokenVersion());
        return new AuthResponse(token, user.getRole(), UserResponse.from(user));
    }
}
