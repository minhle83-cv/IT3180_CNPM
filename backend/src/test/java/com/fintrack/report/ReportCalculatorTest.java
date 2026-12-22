package com.fintrack.report;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class ReportCalculatorTest {

    @Test
    void kyTruocBang0_phanTramLaNull() {
        assertThat(ReportCalculator.changePercent(500_000, 0)).isNull();
        assertThat(ReportCalculator.changePercent(0, 0)).isNull();
    }

    @Test
    void phanTramThayDoi_tangGiamVaLamTronMotChuSo() {
        assertThat(ReportCalculator.changePercent(1_200_000, 1_000_000)).isEqualTo(20.0);
        assertThat(ReportCalculator.changePercent(0, 1_000_000)).isEqualTo(-100.0);
        assertThat(ReportCalculator.changePercent(4, 3)).isEqualTo(33.3);
        assertThat(ReportCalculator.changePercent(5, 3)).isEqualTo(66.7);
    }

    @Test
    void tyTrong_tongBang0ThiTra0() {
        assertThat(ReportCalculator.sharePercent(1, 3)).isEqualTo(33.3);
        assertThat(ReportCalculator.sharePercent(0, 0)).isZero();
    }

    @Test
    void soTienRatLon_khongTran() {
        long huge = Long.MAX_VALUE / 2;
        assertThat(ReportCalculator.sharePercent(huge, huge)).isEqualTo(100.0);
    }
}
