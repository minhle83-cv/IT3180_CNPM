package com.fintrack.admin.dto;

public record OverviewResponse(
        long totalUsers, long activeUsers, long totalTransactions,
        long newUsersThisMonth, long transactionsThisMonth) {}
