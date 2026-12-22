package com.fintrack.report.dto;

/** Phần trăm thay đổi là null khi kỳ trước bằng 0. */
public record ReportSummary(
        long income, long expense, long balance, Previous previous,
        Double incomeChangePercent, Double expenseChangePercent) {

    public record Previous(long income, long expense, long balance) {}
}
