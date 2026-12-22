package com.fintrack.insight;

import static org.assertj.core.api.Assertions.assertThat;

import com.fintrack.common.dto.TxnType;
import org.junit.jupiter.api.Test;

/** Hàm thuần, không nạp Spring. */
class InsightRulesTest {

    @Test
    void duBao_4TrieuSau10Ngay_thang30Ngay_la12Trieu() {
        assertThat(InsightRules.forecast(4_000_000, 10, 30)).isEqualTo(12_000_000);
        assertThat(InsightRules.forecast(1_000_000, 31, 31)).isEqualTo(1_000_000);
        assertThat(InsightRules.forecast(0, 1, 28)).isZero();
    }

    @Test
    void chiNhieuHonThu_bangNhauThiKhong() {
        assertThat(InsightRules.isExpenseOverIncome(1_000, 1_001)).isTrue();
        assertThat(InsightRules.isExpenseOverIncome(1_000, 1_000)).isFalse();
    }

    @Test
    void chiTang_tuDung20PhanTram_kyTruocBang0ThiKhong() {
        assertThat(InsightRules.isExpenseIncreased(1_200_000, 1_000_000)).isTrue();
        // 19,9999% làm tròn thành 20,0 nhưng chưa đủ ngưỡng
        assertThat(InsightRules.isExpenseIncreased(1_199_999, 1_000_000)).isFalse();
        assertThat(InsightRules.isExpenseIncreased(500_000, 1_000_000)).isFalse();
        assertThat(InsightRules.isExpenseIncreased(1_000_000, 0)).isFalse();
    }

    @Test
    void danhMucChiPhoi_tuDung40PhanTram() {
        assertThat(InsightRules.isDominant(400_000, 1_000_000)).isTrue();
        assertThat(InsightRules.isDominant(399_999, 1_000_000)).isFalse();
        assertThat(InsightRules.isDominant(0, 0)).isFalse();
    }

    @Test
    void tuKhoa_khongPhanBietDauVaHoaThuong() {
        assertThat(CategoryKeywords.match(TxnType.EXPENSE, "Cà phê với bạn")).contains("Ăn uống");
        assertThat(CategoryKeywords.match(TxnType.EXPENSE, "CA PHE")).contains("Ăn uống");
        assertThat(CategoryKeywords.match(TxnType.EXPENSE, "Đổ xăng, rửa xe")).contains("Đi lại");
        assertThat(CategoryKeywords.match(TxnType.EXPENSE, "tiền điện tháng 11")).contains("Hóa đơn");
    }

    @Test
    void tuKhoa_chiKhopTronTuVaDungLoai() {
        assertThat(CategoryKeywords.match(TxnType.EXPENSE, "comment")).isEmpty();
        assertThat(CategoryKeywords.match(TxnType.EXPENSE, "trả nợ")).isEmpty();
        assertThat(CategoryKeywords.match(TxnType.INCOME, "cà phê")).isEmpty();
        assertThat(CategoryKeywords.match(TxnType.EXPENSE, "!!!")).isEmpty();
    }

    @Test
    void tuKhoaDaiHonDuocUuTien() {
        assertThat(CategoryKeywords.match(TxnType.INCOME, "lương tháng 11")).contains("Lương");
        assertThat(CategoryKeywords.match(TxnType.INCOME, "Lương tháng 13")).contains("Thưởng");
    }
}
