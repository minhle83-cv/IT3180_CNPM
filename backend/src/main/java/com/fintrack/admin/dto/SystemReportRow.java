package com.fintrack.admin.dto;

/** Số liệu cộng gộp của toàn hệ thống trong một kỳ (BR09). */
public record SystemReportRow(
        String period, long newUsers, long transactionCount, long totalIncome, long totalExpense) {}
