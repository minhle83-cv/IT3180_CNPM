package com.fintrack.admin.dto;

import com.fintrack.common.security.Role;
import com.fintrack.common.security.UserStatus;
import com.fintrack.user.User;
import java.time.Instant;

public record AdminUserResponse(
        long id, String email, String fullName, Role role, UserStatus status, Instant createdAt) {
    public static AdminUserResponse from(User user) {
        return new AdminUserResponse(
                user.getId(), user.getEmail(), user.getFullName(), user.getRole(),
                user.getStatus(), user.getCreatedAt());
    }
}
