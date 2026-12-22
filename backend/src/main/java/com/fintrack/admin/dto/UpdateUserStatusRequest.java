package com.fintrack.admin.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

/** Không nhận DELETED: xóa tài khoản phải đi qua DELETE. */
public record UpdateUserStatusRequest(
        @NotNull(message = "Chọn trạng thái")
        @Pattern(regexp = "ACTIVE|LOCKED", message = "Trạng thái chỉ được là ACTIVE hoặc LOCKED")
        String status) {}
