package com.fintrack.auth.dto;

import com.fintrack.common.security.Role;
import com.fintrack.user.dto.UserResponse;

public record AuthResponse(String token, Role role, UserResponse user) {}
