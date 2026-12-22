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
import java.time.Clock;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
public class AuthService {

    private final UserService userService;
    private final JwtService jwtService;
    private final PasswordEncoder passwordEncoder;
    private final Clock clock;
    private final String dummyHash;

    public AuthService(
            UserService userService, JwtService jwtService, PasswordEncoder passwordEncoder, Clock clock) {
        this.userService = userService;
        this.jwtService = jwtService;
        this.passwordEncoder = passwordEncoder;
        this.clock = clock;
        this.dummyHash = passwordEncoder.encode("mat-khau-gia");
    }

    public AuthResponse register(RegisterRequest request) {
        return issue(userService.create(request.email(), request.password(), request.fullName()));
    }

    /**
     * Không gắn @Transactional: lỗi 401 sẽ rollback luôn bộ đếm sai mật khẩu, BR11 không bao giờ chạy.
     * Xem ARCHITECTURE.md mục 8.1.
     */
    public AuthResponse login(LoginRequest request) {
        User user = userService.findByEmail(request.email())
                .filter(found -> found.getStatus() != UserStatus.DELETED)
                .orElse(null);
        if (user == null) {
            // Vẫn so khớp một lần, để thời gian phản hồi không lộ email nào đã đăng ký.
            passwordEncoder.matches(request.password(), dummyHash);
            throw badCredentials();
        }
        if (user.isLoginLockedAt(clock.instant())) {
            throw new AppException(HttpStatus.FORBIDDEN, "LOGIN_TEMP_LOCKED",
                    "Bạn đã nhập sai mật khẩu quá nhiều lần, vui lòng thử lại sau 15 phút");
        }
        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            userService.recordFailedLogin(user.getId());
            throw badCredentials();
        }
        if (user.getStatus() == UserStatus.LOCKED) {
            throw new AppException(HttpStatus.FORBIDDEN, "ACCOUNT_LOCKED", "Tài khoản đã bị khóa");
        }
        userService.resetFailedLogin(user.getId());
        return issue(user);
    }

    private static AppException badCredentials() {
        return new AppException(HttpStatus.UNAUTHORIZED, "BAD_CREDENTIALS", "Email hoặc mật khẩu chưa đúng");
    }

    private AuthResponse issue(User user) {
        String token = jwtService.issue(user.getId(), user.getRole(), user.getTokenVersion());
        return new AuthResponse(token, user.getRole(), UserResponse.from(user));
    }
}
