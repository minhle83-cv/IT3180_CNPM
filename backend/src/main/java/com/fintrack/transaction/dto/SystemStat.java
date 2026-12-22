package com.fintrack.transaction.dto;

/** Số liệu toàn hệ thống theo kỳ, không chứa giao dịch cụ thể (BR09). */
public record SystemStat(String period, long transactionCount, long income, long expense) {}
