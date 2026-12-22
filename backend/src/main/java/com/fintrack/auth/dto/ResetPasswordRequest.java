package com.fintrack.auth.dto;

import com.fintrack.user.ValidPassword;
import jakarta.validation.constraints.NotBlank;

public record ResetPasswordRequest(
        @NotBlank(message = "Link đặt lại mật khẩu không hợp lệ") String token,
        @ValidPassword String newPassword) {}
