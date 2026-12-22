package com.fintrack.common.event;

/** Cảnh báo trả về cho giao diện. categoryName = null nghĩa là ngân sách tổng. level: NEAR hoặc OVER. */
public record BudgetAlert(
        long budgetId, String level, String categoryName, long spent, long limitAmount, String message) {}
