package com.fintrack.insight;

/** Công thức và ngưỡng ở ARCHITECTURE.md mục 8.4. Hàm thuần, so sánh bằng số nguyên để không lệch do làm tròn. */
public final class InsightRules {

    private static final int INCREASE_PERCENT = 20;
    private static final int DOMINANT_PERCENT = 40;

    private InsightRules() {}

    /** Đã chi × số ngày của tháng ÷ số ngày đã qua. Nhân trước, chia sau. */
    public static long forecast(long spent, int daysPassed, int daysInMonth) {
        return spent * daysInMonth / daysPassed;
    }

    public static boolean isExpenseOverIncome(long income, long expense) {
        return expense > income;
    }

    /** Chi tăng từ 20% so với kỳ trước. Kỳ trước bằng 0 thì không có gì để so. */
    public static boolean isExpenseIncreased(long current, long previous) {
        return previous > 0 && (current - previous) * 100 >= previous * INCREASE_PERCENT;
    }

    /** Một danh mục chiếm từ 40% tổng chi. */
    public static boolean isDominant(long categoryAmount, long totalExpense) {
        return totalExpense > 0 && categoryAmount * 100 >= totalExpense * DOMINANT_PERCENT;
    }
}
