package com.fintrack.auth.dto;

import com.fintrack.user.ValidPassword;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record RegisterRequest(
        @NotBlank(message = "Email không được để trống")
        @Email(message = "Email chưa đúng định dạng")
        @Size(max = 150, message = "Email tối đa 150 ký tự")
        String email,
        @ValidPassword String password,
        @NotBlank(message = "Họ tên không được để trống")
        @Size(min = 2, max = 100, message = "Họ tên cần 2–100 ký tự")
        String fullName) {

    /** Bỏ khoảng trắng thừa trước khi kiểm tra độ dài. */
    public RegisterRequest {
        email = email == null ? null : email.strip();
        fullName = fullName == null ? null : fullName.strip();
    }
}
