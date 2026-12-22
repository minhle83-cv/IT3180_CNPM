package com.fintrack.report;

import java.math.BigDecimal;
import java.math.RoundingMode;

/** Hàm thuần tính phần trăm cho báo cáo. Kết quả có một chữ số thập phân. */
public final class ReportCalculator {

    private static final BigDecimal HUNDRED = BigDecimal.valueOf(100);

    private ReportCalculator() {}

    /** Phần trăm thay đổi so với kỳ trước; kỳ trước bằng 0 → null. */
    public static Double changePercent(long current, long previous) {
        return previous == 0 ? null : percent(current - previous, previous);
    }

    /** Tỷ trọng của một phần trong tổng; tổng bằng 0 → 0. */
    public static double sharePercent(long part, long total) {
        return total == 0 ? 0 : percent(part, total);
    }

    private static double percent(long part, long whole) {
        return BigDecimal.valueOf(part)
                .multiply(HUNDRED)
                .divide(BigDecimal.valueOf(whole), 1, RoundingMode.HALF_UP)
                .doubleValue();
    }
}
