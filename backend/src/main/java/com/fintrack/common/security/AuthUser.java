package com.fintrack.common.security;

/** Người dùng của request hiện tại. Controller lấy bằng @AuthenticationPrincipal AuthUser. */
public record AuthUser(long id, Role role, UserStatus status, int tokenVersion) {}
