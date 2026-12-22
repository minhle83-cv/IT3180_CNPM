package com.fintrack.saving;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.LocalDate;
import org.junit.jupiter.api.Test;

/** Hàm thuần ở ARCHITECTURE.md mục 8.3, không nạp Spring. */
class GoalCalculatorTest {

    private static final LocalDate TODAY = LocalDate.of(2026, 11, 15);

    @Test
    void conThieu9TrieuTrong6Thang_goiY1Trieu5() {
        assertThat(GoalCalculator.monthlySuggestion(10_000_000, 1_000_000, TODAY.plusMonths(6), TODAY))
                .isEqualTo(1_500_000);
    }

    @Test
    void goiY_lamTronLen() {
        // còn thiếu 10.000.000 trong 3 tháng → 3.333.334
        assertThat(GoalCalculator.monthlySuggestion(10_000_000, 0, TODAY.plusMonths(3), TODAY))
                .isEqualTo(3_333_334);
    }

    @Test
    void soThangConLai_lamTronLenVaToiThieu1() {
        assertThat(GoalCalculator.monthsLeft(TODAY, TODAY.plusMonths(6))).isEqualTo(6);
        assertThat(GoalCalculator.monthsLeft(TODAY, TODAY.plusMonths(6).plusDays(1))).isEqualTo(7);
        assertThat(GoalCalculator.monthsLeft(TODAY, TODAY.plusDays(1))).isEqualTo(1);
        assertThat(GoalCalculator.monthsLeft(TODAY, TODAY)).isEqualTo(1);
        assertThat(GoalCalculator.monthsLeft(TODAY, TODAY.minusDays(10))).isEqualTo(1);
    }

    @Test
    void daDuTien_goiYBang0() {
        assertThat(GoalCalculator.monthlySuggestion(5_000_000, 6_000_000, TODAY.plusMonths(2), TODAY)).isZero();
    }

    @Test
    void trangThai_duTienLaHoanThanh_keCaKhiQuaHan() {
        assertThat(GoalCalculator.status(1_000, 1_000, TODAY.plusDays(5), TODAY)).isEqualTo(GoalStatus.COMPLETED);
        assertThat(GoalCalculator.status(1_000, 1_500, TODAY.minusDays(5), TODAY)).isEqualTo(GoalStatus.COMPLETED);
    }

    @Test
    void trangThai_quaHanChuaDu_laOverdue() {
        assertThat(GoalCalculator.status(1_000, 999, TODAY.minusDays(1), TODAY)).isEqualTo(GoalStatus.OVERDUE);
    }

    @Test
    void trangThai_dungNgayHanVanDangThucHien() {
        assertThat(GoalCalculator.status(1_000, 0, TODAY, TODAY)).isEqualTo(GoalStatus.IN_PROGRESS);
    }

    @Test
    void phanTramVaConThieu() {
        assertThat(GoalCalculator.percent(3_000, 1_000)).isEqualTo(33);
        assertThat(GoalCalculator.percent(1_000, 1_500)).isEqualTo(150);
        assertThat(GoalCalculator.remaining(1_000, 1_500)).isZero();
        assertThat(GoalCalculator.remaining(1_000, 400)).isEqualTo(600);
    }

    @Test
    void phanTram_soLonKhongTran() {
        assertThat(GoalCalculator.percent(999_999_999_999L, 999_999_999_999L)).isEqualTo(100);
        assertThat(GoalCalculator.percent(1, 999_999_999_999L)).isEqualTo(99_999_999_999_900L);
    }
}
