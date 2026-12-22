package com.fintrack.report;

import static org.hamcrest.Matchers.nullValue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fintrack.category.Category;
import com.fintrack.category.CategoryRepository;
import com.fintrack.category.CategoryService;
import com.fintrack.common.dto.GroupBy;
import com.fintrack.common.dto.Period;
import com.fintrack.common.dto.TxnType;
import com.fintrack.support.IntegrationTest;
import com.fintrack.transaction.TransactionQueryService;
import com.fintrack.transaction.dto.CategorySum;
import com.fintrack.transaction.dto.PeriodSum;
import com.fintrack.transaction.dto.Totals;
import com.fintrack.user.User;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.ResultActions;

/** UC11. Hàm tổng hợp của module transaction và category được giả lập (AGENTS.md PV6). */
class ReportControllerTest extends IntegrationTest {

    private static final Period NOVEMBER = new Period(LocalDate.of(2026, 11, 1), LocalDate.of(2026, 11, 30));
    private static final Period BEFORE_NOVEMBER = new Period(LocalDate.of(2026, 10, 2), LocalDate.of(2026, 10, 31));
    private static final String NOVEMBER_QUERY = "from=2026-11-01&to=2026-11-30";

    @Autowired private CategoryRepository categoryRepository;
    @MockitoBean private TransactionQueryService transactionQueryService;
    @MockitoBean private CategoryService categoryService;

    private User userA;
    private User userB;

    @BeforeEach
    void setUp() {
        userA = createUser("a@example.com");
        userB = createUser("b@example.com");
        when(transactionQueryService.totals(anyLong(), any())).thenReturn(new Totals(0, 0));
    }

    private ResultActions getReport(User user, String path) throws Exception {
        return mvc.perform(get("/api/reports" + path).header("Authorization", bearer(user)));
    }

    @Test
    void tongHop_soSanhVoiKyLienTruocCungSoNgay() throws Exception {
        when(transactionQueryService.totals(userA.getId(), NOVEMBER)).thenReturn(new Totals(10_000_000, 6_000_000));
        when(transactionQueryService.totals(userA.getId(), BEFORE_NOVEMBER))
                .thenReturn(new Totals(8_000_000, 9_000_000));

        getReport(userA, "/summary?" + NOVEMBER_QUERY)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.income").value(10_000_000))
                .andExpect(jsonPath("$.data.expense").value(6_000_000))
                .andExpect(jsonPath("$.data.balance").value(4_000_000))
                .andExpect(jsonPath("$.data.previous.income").value(8_000_000))
                .andExpect(jsonPath("$.data.previous.expense").value(9_000_000))
                .andExpect(jsonPath("$.data.previous.balance").value(-1_000_000))
                .andExpect(jsonPath("$.data.incomeChangePercent").value(25.0))
                .andExpect(jsonPath("$.data.expenseChangePercent").value(-33.3));
    }

    @Test
    void tongHop_kyTruocBang0_phanTramNull() throws Exception {
        when(transactionQueryService.totals(userA.getId(), NOVEMBER)).thenReturn(new Totals(1_000_000, 500_000));

        getReport(userA, "/summary?" + NOVEMBER_QUERY)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.previous.income").value(0))
                .andExpect(jsonPath("$.data.incomeChangePercent").value(nullValue()))
                .andExpect(jsonPath("$.data.expenseChangePercent").value(nullValue()));
    }

    @Test
    void theoDanhMuc_macDinhKhoanChi_coTenVaTyTrong() throws Exception {
        Category food = systemCategory("Ăn uống");
        Category bus = systemCategory("Đi lại");
        when(transactionQueryService.sumByCategory(userA.getId(), TxnType.EXPENSE, NOVEMBER))
                .thenReturn(List.of(new CategorySum(food.getId(), 2_000_000), new CategorySum(bus.getId(), 1_000_000)));
        when(categoryService.getByIds(anyCollection())).thenReturn(Map.of(food.getId(), food, bus.getId(), bus));

        getReport(userA, "/by-category?" + NOVEMBER_QUERY)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.length()").value(2))
                .andExpect(jsonPath("$.data[0].category.name").value("Ăn uống"))
                .andExpect(jsonPath("$.data[0].category.icon").value("utensils"))
                .andExpect(jsonPath("$.data[0].amount").value(2_000_000))
                .andExpect(jsonPath("$.data[0].percent").value(66.7))
                .andExpect(jsonPath("$.data[1].percent").value(33.3));
    }

    @Test
    void theoDanhMuc_khongCoGiaoDich_traDanhSachRong() throws Exception {
        getReport(userA, "/by-category?type=INCOME&" + NOVEMBER_QUERY)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.length()").value(0));
        verify(transactionQueryService).sumByCategory(userA.getId(), TxnType.INCOME, NOVEMBER);
    }

    @Test
    void xuHuong_giuNguyenKyTrongBang0() throws Exception {
        Period twoMonths = new Period(LocalDate.of(2026, 10, 1), LocalDate.of(2026, 11, 30));
        when(transactionQueryService.sumByPeriod(userA.getId(), twoMonths, GroupBy.MONTH))
                .thenReturn(List.of(new PeriodSum("2026-10", 0, 0), new PeriodSum("2026-11", 5_000_000, 700_000)));

        getReport(userA, "/trend?from=2026-10-01&to=2026-11-30&groupBy=MONTH")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[0].period").value("2026-10"))
                .andExpect(jsonPath("$.data[0].income").value(0))
                .andExpect(jsonPath("$.data[0].expense").value(0))
                .andExpect(jsonPath("$.data[1].income").value(5_000_000))
                .andExpect(jsonPath("$.data[1].expense").value(700_000));
    }

    @Test
    void khoangNgaySai_tra400OCaBaApi() throws Exception {
        for (String path : List.of("/summary?", "/by-category?", "/trend?groupBy=DAY&")) {
            // from sau to; 367 ngày; thiếu to; ngày sai định dạng
            for (String range : List.of(
                    "from=2026-11-02&to=2026-11-01",
                    "from=2025-01-01&to=2026-01-02",
                    "from=2026-11-01",
                    "from=01-11-2026&to=2026-11-30")) {
                getReport(userA, path + range)
                        .andExpect(status().isBadRequest())
                        .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"));
            }
        }
        verifyNoInteractions(transactionQueryService);
    }

    @Test
    void khoang366Ngay_duocChapNhan() throws Exception {
        getReport(userA, "/summary?from=2025-01-01&to=2026-01-01").andExpect(status().isOk());
    }

    @Test
    void groupByHoacLoaiSai_tra400() throws Exception {
        getReport(userA, "/trend?" + NOVEMBER_QUERY)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.groupBy").exists());
        getReport(userA, "/trend?groupBy=WEEK&" + NOVEMBER_QUERY)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.groupBy").exists());
        getReport(userA, "/by-category?type=KHAC&" + NOVEMBER_QUERY)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.type").exists());
    }

    @Test
    void nguoiDungBKhongThaySoLieuCuaA() throws Exception {
        when(transactionQueryService.totals(eq(userA.getId()), any())).thenReturn(new Totals(9_000_000, 1_000_000));

        getReport(userB, "/summary?userId=" + userA.getId() + "&" + NOVEMBER_QUERY)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.income").value(0));
        verify(transactionQueryService, never()).totals(eq(userA.getId()), any());
    }

    @Test
    void chuaDangNhap_tra401() throws Exception {
        mvc.perform(get("/api/reports/summary?" + NOVEMBER_QUERY)).andExpect(status().isUnauthorized());
    }

    private Category systemCategory(String name) {
        return categoryRepository.findById(systemCategoryId(name, "EXPENSE")).orElseThrow();
    }
}
