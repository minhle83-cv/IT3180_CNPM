package com.fintrack.admin.dto;

import com.fintrack.common.security.Role;
import com.fintrack.common.security.UserStatus;
import com.fintrack.user.User;
import java.time.Instant;
import java.time.LocalDate;

/** Chỉ có số lượng và ngày hoạt động, không có số tiền hay ghi chú (BR09). */
public record AdminUserDetailResponse(
        long id, String email, String fullName, Role role, UserStatus status, Instant createdAt,
        long transactionCount, LocalDate lastActivityDate) {
    public static AdminUserDetailResponse from(User user, long transactionCount, LocalDate lastActivityDate) {
        return new AdminUserDetailResponse(
                user.getId(), user.getEmail(), user.getFullName(), user.getRole(),
                user.getStatus(), user.getCreatedAt(), transactionCount, lastActivityDate);
    }
}
