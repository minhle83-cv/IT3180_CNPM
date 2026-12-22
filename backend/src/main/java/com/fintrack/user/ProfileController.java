package com.fintrack.user;

import com.fintrack.common.dto.ApiResponse;
import com.fintrack.common.security.AuthUser;
import com.fintrack.common.security.JwtService;
import com.fintrack.user.dto.ChangePasswordRequest;
import com.fintrack.user.dto.TokenResponse;
import com.fintrack.user.dto.UpdateProfileRequest;
import com.fintrack.user.dto.UserResponse;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Hồ sơ của chính người đang đăng nhập (UC04). Không nhận id từ client nên không thể sửa của người khác. */
@RestController
@RequestMapping("/api/me")
public class ProfileController {

    private final UserService userService;
    private final JwtService jwtService;

    public ProfileController(UserService userService, JwtService jwtService) {
        this.userService = userService;
        this.jwtService = jwtService;
    }

    @GetMapping
    public ApiResponse<UserResponse> get(@AuthenticationPrincipal AuthUser me) {
        return ApiResponse.of(UserResponse.from(userService.getById(me.id())));
    }

    @PutMapping
    public ApiResponse<UserResponse> update(
            @AuthenticationPrincipal AuthUser me, @Valid @RequestBody UpdateProfileRequest request) {
        User user = userService.updateProfile(me.id(), request.fullName(), request.alertThreshold());
        return ApiResponse.of(UserResponse.from(user));
    }

    /** Mọi token cũ mất hiệu lực, nên trả token mới để thiết bị đang dùng không bị đăng xuất. */
    @PutMapping("/password")
    public ApiResponse<TokenResponse> changePassword(
            @AuthenticationPrincipal AuthUser me, @Valid @RequestBody ChangePasswordRequest request) {
        User user = userService.changeOwnPassword(me.id(), request.currentPassword(), request.newPassword());
        String token = jwtService.issue(user.getId(), user.getRole(), user.getTokenVersion());
        return ApiResponse.of(new TokenResponse(token));
    }
}
