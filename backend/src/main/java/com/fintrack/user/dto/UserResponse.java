package com.fintrack.user.dto;

import com.fintrack.common.security.Role;
import com.fintrack.user.User;
import java.time.Instant;

public record UserResponse(
        long id, String email, String fullName, Role role, int alertThreshold, Instant createdAt) {
    public static UserResponse from(User user) {
        return new UserResponse(
                user.getId(), user.getEmail(), user.getFullName(), user.getRole(),
                user.getAlertThreshold(), user.getCreatedAt());
    }
}
