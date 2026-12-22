package com.fintrack.insight;

import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.nullValue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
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
import com.fintrack.common.config.AppProperties;
import com.fintrack.common.dto.Period;
import com.fintrack.common.dto.TxnType;
import com.fintrack.common.security.JwtService;
import com.fintrack.support.IntegrationTest;
import com.fintrack.transaction.TransactionQueryService;
import com.fintrack.transaction.dto.CategorySum;
import com.fintrack.transaction.dto.Totals;
import com.fintrack.user.User;
import java.time.Clock;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Primary;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.ResultActions;

/** UC11, phần thông minh. Hôm nay cố định là 10/11/2026. Module transaction và category được giả lập (PV6). */
class InsightControllerTest extends IntegrationTest {

    private static final Period NOVEMBER = new Period(LocalDate.of(2026, 11, 1), LocalDate.of(2026, 11, 30));
    private static final String COMMENTS = "/comments?from=2026-11-01&to=2026-11-30";

    @TestConfiguration
    static class FixedClock {
        @Bean
        @Primary
        Clock fixedClock() {
            ZoneId zone = ZoneId.of("Asia/Ho_Chi_Minh");
            return Clock.fixed(LocalDate.of(2026, 11, 10).atStartOfDay(zone).toInstant(), zone);
        }
    }

    @Autowired private AppProperties appProperties;
    @Autowired private CategoryRepository categoryRepository;
    @MockitoBean private TransactionQueryService transactionQueryService;
    @MockitoBean private CategoryService categoryService;

    private User userA;
    private User userB;
    private Category food;
    private Category bus;

    @BeforeEach
    void setUp() {
        userA = createUser("a@example.com");
        userB = createUser("b@example.com");
        food = systemCategory("Ăn uống");
        bus = systemCategory("Đi lại");
        when(transactionQueryService.totals(anyLong(), any())).thenReturn(new Totals(0, 0));
        when(transactionQueryService.topCategoryByNote(anyLong(), any(), anyString())).thenReturn(Optional.empty());
        when(categoryService.getByIds(any())).thenReturn(Map.of(food.getId(), food, bus.getId(), bus));
        when(categoryService.listSystem()).thenReturn(List.of(food, bus));
    }

    /** Clock của test đứng yên nhưng hạn token được kiểm tra theo giờ thật, nên cấp token bằng giờ thật. */
    @Override
    protected String bearer(User user) {
        JwtService realTimeJwt = new JwtService(appProperties, Clock.systemUTC());
        return "Bearer " + realTimeJwt.issue(user.getId(), user.getRole(), user.getTokenVersion());
    }

    private Category systemCategory(String name) {
        return categoryRepository.findById(systemCategoryId(name, "EXPENSE")).orElseThrow();
    }

    private ResultActions getInsight(User user, String path) throws Exception {
        return mvc.perform(get("/api/insights" + path).header("Authorization", bearer(user)));
    }

    private ResultActions suggest(User user, String type, String note) throws Exception {
        return mvc.perform(get("/api/insights/category-suggestion")
                .param("type", type).param("note", note).header("Authorization", bearer(user)));
    }

    private void givenNovember(Totals current, long previousExpense, CategorySum... byCategory) {
        when(transactionQueryService.totals(userA.getId(), NOVEMBER)).thenReturn(current);
        when(transactionQueryService.totals(userA.getId(), NOVEMBER.previous()))
                .thenReturn(new Totals(0, previousExpense));
        when(transactionQueryService.sumByCategory(userA.getId(), TxnType.EXPENSE, NOVEMBER))
                .thenReturn(List.of(byCategory));
    }

    @Test
    void duBao_thangHienTai() throws Exception {
        when(transactionQueryService.sumExpense(userA.getId(), YearMonth.of(2026, 11), null)).thenReturn(4_000_000L);
        getInsight(userA, "/forecast")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.spent").value(4_000_000))
                .andExpect(jsonPath("$.data.forecast").value(12_000_000))
                .andExpect(jsonPath("$.data.daysPassed").value(10))
                .andExpect(jsonPath("$.data.daysInMonth").value(30));
    }

    @Test
    void nhanXet_khopCaBaQuyTac() throws Exception {
        givenNovember(new Totals(1_500_000, 3_000_000), 2_000_000,
                new CategorySum(food.getId(), 2_000_000), new CategorySum(bus.getId(), 1_000_000));
        getInsight(userA, COMMENTS)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[*].code")
                        .value(contains("EXPENSE_OVER_INCOME", "EXPENSE_INCREASED", "CATEGORY_DOMINANT")))
                .andExpect(jsonPath("$.data[0].message").value("Bạn đã chi nhiều hơn thu 1.500.000 đ"))
                .andExpect(jsonPath("$.data[1].message").value("Chi tiêu tăng 50% so với kỳ trước"))
                .andExpect(jsonPath("$.data[2].message").value("Danh mục \"Ăn uống\" chiếm 66,7% tổng chi"));
    }

    @Test
    void nhanXet_khongKhopQuyTacNao_traRong() throws Exception {
        givenNovember(new Totals(5_000_000, 1_100_000), 1_000_000,
                new CategorySum(food.getId(), 400_000), new CategorySum(bus.getId(), 350_000));
        getInsight(userA, COMMENTS).andExpect(status().isOk()).andExpect(jsonPath("$.data.length()").value(0));
    }

    @Test
    void nhanXet_khongCoGiaoDich_traRong() throws Exception {
        getInsight(userA, COMMENTS).andExpect(status().isOk()).andExpect(jsonPath("$.data.length()").value(0));
    }

    @Test
    void nhanXet_khoangNgaySai_tra400() throws Exception {
        for (String range : List.of("?from=2026-11-02&to=2026-11-01", "?from=2025-01-01&to=2026-01-02", "?from=2026-11-01")) {
            getInsight(userA, "/comments" + range)
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"));
        }
        verifyNoInteractions(transactionQueryService);
    }

    @Test
    void goiY_uuTienLichSuHonTuKhoa() throws Exception {
        when(transactionQueryService.topCategoryByNote(userA.getId(), TxnType.EXPENSE, "cà phê"))
                .thenReturn(Optional.of(bus.getId()));
        suggest(userA, "EXPENSE", "cà phê")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.category.name").value("Đi lại"));
    }

    @Test
    void goiY_chuaCoLichSu_traBangTuKhoa() throws Exception {
        suggest(userA, "EXPENSE", "cà phê")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.category.id").value(food.getId()))
                .andExpect(jsonPath("$.data.category.name").value("Ăn uống"))
                .andExpect(jsonPath("$.data.category.icon").value("utensils"));
    }

    @Test
    void goiY_boQuaDanhMucDaAn() throws Exception {
        bus.setHidden(true);
        food.setHidden(true);
        when(transactionQueryService.topCategoryByNote(userA.getId(), TxnType.EXPENSE, "cà phê"))
                .thenReturn(Optional.of(bus.getId()));
        suggest(userA, "EXPENSE", "cà phê")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.category").value(nullValue()));
    }

    @Test
    void goiY_khongKhopHoacGhiChuTrong_traNull() throws Exception {
        for (String note : List.of("xyz", "   ")) {
            suggest(userA, "EXPENSE", note)
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.category").value(nullValue()));
        }
    }

    @Test
    void goiY_thamSoSai_tra400() throws Exception {
        suggest(userA, "KHAC", "cà phê")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.type").exists());
        suggest(userA, "EXPENSE", "a".repeat(256))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.note").exists());
        getInsight(userA, "/category-suggestion?type=EXPENSE")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.note").exists());
    }

    @Test
    void nguoiDungBKhongDungDuLieuCuaA() throws Exception {
        givenNovember(new Totals(0, 9_000_000), 1_000_000, new CategorySum(food.getId(), 9_000_000));
        when(transactionQueryService.topCategoryByNote(userA.getId(), TxnType.EXPENSE, "xyz"))
                .thenReturn(Optional.of(bus.getId()));

        getInsight(userB, COMMENTS).andExpect(jsonPath("$.data.length()").value(0));
        getInsight(userB, "/forecast").andExpect(jsonPath("$.data.spent").value(0));
        suggest(userB, "EXPENSE", "xyz").andExpect(jsonPath("$.data.category").value(nullValue()));

        verify(transactionQueryService, never()).totals(eq(userA.getId()), any());
        verify(transactionQueryService, never()).sumExpense(eq(userA.getId()), any(), any());
        verify(transactionQueryService, never()).topCategoryByNote(eq(userA.getId()), any(), any());
    }

    @Test
    void chuaDangNhap_tra401() throws Exception {
        mvc.perform(get("/api/insights/forecast")).andExpect(status().isUnauthorized());
    }
}
