package com.fintrack.user;

import com.fintrack.common.dto.ApiResponse;
import com.fintrack.common.security.JwtService;
import com.fintrack.common.security.Role;
import java.time.Instant;
import org.springframework.context.annotation.Profile;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * TẠM THỜI: đăng nhập không cần mật khẩu để thử giao diện khi module auth chưa merge.
 * Chỉ tồn tại ở profile dev. Xóa file này khi trang đăng nhập thật đã vào master.
 */
@RestController
@Profile("dev")
class DevLoginController {

    private final UserRepository userRepository;
    private final JwtService jwtService;

    DevLoginController(UserRepository userRepository, JwtService jwtService) {
        this.userRepository = userRepository;
        this.jwtService = jwtService;
    }

    record DevUser(long id, String email, String fullName, Role role, int alertThreshold, Instant createdAt) {}

    record DevLogin(String token, Role role, DevUser user) {}

    @PostMapping("/api/auth/dev-login")
    ApiResponse<DevLogin> login(@RequestParam Role role) {
        String email = "dev-" + role.name().toLowerCase() + "@fintrack.local";
        User user = userRepository.findAll().stream()
                .filter(existing -> existing.getEmail().equals(email))
                .findFirst()
                .orElseGet(() -> create(email, role));
        String token = jwtService.issue(user.getId(), user.getRole(), user.getTokenVersion());
        return ApiResponse.of(new DevLogin(token, role, new DevUser(
                user.getId(), email, user.getFullName(), role, user.getAlertThreshold(), user.getCreatedAt())));
    }

    private User create(String email, Role role) {
        User user = new User();
        user.setEmail(email);
        user.setPasswordHash("khong-dang-nhap-bang-mat-khau");
        user.setFullName(role == Role.ADMIN ? "Quản trị thử" : "Người dùng thử");
        user.setRole(role);
        return userRepository.save(user);
    }
}
