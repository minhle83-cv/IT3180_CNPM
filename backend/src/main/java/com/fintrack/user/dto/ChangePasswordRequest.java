package com.fintrack.user.dto;

import com.fintrack.user.ValidPassword;
import jakarta.validation.constraints.NotBlank;

public record ChangePasswordRequest(
        @NotBlank(message = "Mật khẩu hiện tại không được để trống") String currentPassword,
        @ValidPassword String newPassword) {}
