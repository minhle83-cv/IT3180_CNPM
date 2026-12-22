package com.fintrack.saving;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;

/** Hàm thuần cho mục tiêu tiết kiệm (ARCHITECTURE.md mục 8.3). Không phụ thuộc Spring để dễ test. */
public final class GoalCalculator {

    private GoalCalculator() {}

    /** Đủ tiền → COMPLETED; chưa đủ và đã quá hạn → OVERDUE; còn lại IN_PROGRESS. */
    public static GoalStatus status(long targetAmount, long currentAmount, LocalDate deadline, LocalDate today) {
        if (currentAmount >= targetAmount) {
            return GoalStatus.COMPLETED;
        }
        if (today.isAfter(deadline)) {
            return GoalStatus.OVERDUE;
        }
        return GoalStatus.IN_PROGRESS;
    }

    /** Số còn thiếu, tối thiểu 0. */
    public static long remaining(long targetAmount, long currentAmount) {
        return Math.max(0, targetAmount - currentAmount);
    }

    /** Phần trăm đã đạt, làm tròn xuống, có thể lớn hơn 100. Nhân trước, chia sau. */
    public static long percent(long targetAmount, long currentAmount) {
        return currentAmount * 100 / targetAmount;
    }

    /** Số tháng còn lại tới hạn, làm tròn lên, tối thiểu 1. */
    public static long monthsLeft(LocalDate today, LocalDate deadline) {
        if (!deadline.isAfter(today)) {
            return 1;
        }
        long months = ChronoUnit.MONTHS.between(today, deadline);
        if (today.plusMonths(months).isBefore(deadline)) {
            months++;
        }
        return Math.max(1, months);
    }

    /** Gợi ý mỗi tháng = làm tròn lên (số còn thiếu ÷ số tháng còn lại). Đã đủ tiền → 0. */
    public static long monthlySuggestion(long targetAmount, long currentAmount, LocalDate deadline, LocalDate today) {
        long remaining = remaining(targetAmount, currentAmount);
        if (remaining == 0) {
            return 0;
        }
        long months = monthsLeft(today, deadline);
        return (remaining + months - 1) / months;
    }
}
