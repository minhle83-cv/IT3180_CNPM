package com.fintrack.auth.dto;

import jakarta.validation.constraints.NotBlank;

/** Không kiểm tra định dạng: sai kiểu gì cũng chỉ báo sai email hoặc mật khẩu. */
public record LoginRequest(
        @NotBlank(message = "Email không được để trống") String email,
        @NotBlank(message = "Mật khẩu không được để trống") String password) {}
