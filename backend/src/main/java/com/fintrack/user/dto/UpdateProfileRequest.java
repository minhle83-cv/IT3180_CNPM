package com.fintrack.user.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record UpdateProfileRequest(
        @NotBlank(message = "Họ tên không được để trống")
        @Size(min = 2, max = 100, message = "Họ tên cần 2–100 ký tự")
        String fullName,
        @NotNull(message = "Ngưỡng cảnh báo không được để trống")
        @Min(value = 1, message = "Ngưỡng cảnh báo từ 1 đến 99")
        @Max(value = 99, message = "Ngưỡng cảnh báo từ 1 đến 99")
        Integer alertThreshold) {

    /** Bỏ khoảng trắng thừa trước khi kiểm tra độ dài. */
    public UpdateProfileRequest {
        fullName = fullName == null ? null : fullName.strip();
    }
}
