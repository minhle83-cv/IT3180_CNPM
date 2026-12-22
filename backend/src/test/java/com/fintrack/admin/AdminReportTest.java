package com.fintrack.admin;

import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.containsString;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fintrack.common.dto.GroupBy;
import com.fintrack.common.dto.Period;
import com.fintrack.common.security.Role;
import com.fintrack.common.security.UserStatus;
import com.fintrack.support.IntegrationTest;
import com.fintrack.transaction.TransactionQueryService;
import com.fintrack.transaction.dto.SystemStat;
import com.fintrack.user.User;
import com.fintrack.user.UserService;
import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.ResultActions;

class AdminReportTest extends IntegrationTest {

    @MockitoBean private TransactionQueryService transactionQueryService;
    @Autowired private UserService userService;
    @Autowired private Clock clock;
    private String admin;

    @BeforeEach
    void setUp() {
        admin = bearer(createUser("sep@example.com", Role.ADMIN));
    }

    private ResultActions getAsAdmin(String url) throws Exception {
        return mvc.perform(get("/api/admin" + url).header("Authorization", admin));
    }

    private User registeredAt(String email, String instant) {
        User user = createUser(email);
        user.setCreatedAt(Instant.parse(instant));
        return user;
    }

    @ParameterizedTest
    @ValueSource(strings = {"/overview", "/reports", "/reports/export"})
    void nguoiDungThuong_bi403(String url) throws Exception {
        String user = bearer(createUser("an@example.com"));
        mvc.perform(get("/api/admin" + url).header("Authorization", user)).andExpect(status().isForbidden());
    }

    @Test
    void tongQuan_khongTinhTaiKhoanDaXoa() throws Exception {
        long totalBefore = userService.countAll();
        long activeBefore = userService.countActive();
        createUser("an@example.com");
        createUser("binh@example.com").setStatus(UserStatus.LOCKED);
        createUser("chi@example.com").setStatus(UserStatus.DELETED);
        Period month = Period.ofMonth(YearMonth.now(clock));
        long newUsers = userService.countCreatedByPeriod(month, GroupBy.MONTH).getFirst().count();
        when(transactionQueryService.countAll()).thenReturn(120L);
        when(transactionQueryService.systemStats(month, GroupBy.MONTH))
                .thenReturn(List.of(new SystemStat(YearMonth.now(clock).toString(), 9, 100, 50)));

        getAsAdmin("/overview")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalUsers").value(totalBefore + 2))
                .andExpect(jsonPath("$.data.activeUsers").value(activeBefore + 1))
                .andExpect(jsonPath("$.data.totalTransactions").value(120))
                .andExpect(jsonPath("$.data.newUsersThisMonth").value(newUsers))
                .andExpect(jsonPath("$.data.transactionsThisMonth").value(9));
        assertTrue(newUsers >= 4);
    }

    /** 17:00 UTC là 0 giờ hôm sau ở Việt Nam. */
    @Test
    void baoCao_chiaNgayTheoGioVietNam_kyTrongVanCo() throws Exception {
        registeredAt("truoc@example.com", "2001-03-31T16:59:59Z");
        registeredAt("sau@example.com", "2001-03-31T17:00:00Z");
        registeredAt("cuoi@example.com", "2001-04-02T16:59:59Z").setStatus(UserStatus.DELETED);
        registeredAt("ngoai@example.com", "2001-04-02T17:00:00Z");
        Period period = new Period(LocalDate.of(2001, 3, 31), LocalDate.of(2001, 4, 2));
        when(transactionQueryService.systemStats(period, GroupBy.DAY))
                .thenReturn(List.of(new SystemStat("2001-04-01", 3, 5_000_000_000L, 70_000)));

        getAsAdmin("/reports?from=2001-03-31&to=2001-04-02&groupBy=DAY")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[*].period").value(contains("2001-03-31", "2001-04-01", "2001-04-02")))
                .andExpect(jsonPath("$.data[*].newUsers").value(contains(1, 1, 1)))
                .andExpect(jsonPath("$.data[*].transactionCount").value(contains(0, 3, 0)))
                .andExpect(jsonPath("$.data[1].totalIncome").value(5_000_000_000L));
        getAsAdmin("/reports?from=2001-03-31&to=2001-04-02&groupBy=MONTH")
                .andExpect(jsonPath("$.data[*].period").value(contains("2001-03", "2001-04")))
                .andExpect(jsonPath("$.data[*].newUsers").value(contains(1, 2)));
    }

    @ParameterizedTest
    @ValueSource(strings = {
        "from=2001-04-02&to=2001-04-01&groupBy=DAY",
        "from=2001-01-01&to=2002-01-02&groupBy=DAY",
        "from=2001-02-30&to=2001-04-01&groupBy=DAY",
        "from=2001-01-01&to=2001-01-02&groupBy=YEAR",
        "from=2001-01-01&groupBy=DAY"})
    void thamSoSai_tra400(String query) throws Exception {
        for (String url : List.of("/reports?", "/reports/export?")) {
            getAsAdmin(url + query)
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"));
        }
    }

    @Test
    void xuatCsv_coBomVaDungDau() throws Exception {
        Period day = new Period(LocalDate.of(2001, 4, 1), LocalDate.of(2001, 4, 1));
        when(transactionQueryService.systemStats(day, GroupBy.DAY))
                .thenReturn(List.of(new SystemStat("2001-04-01", 3, 5_000_000_000L, 70_000)));
        byte[] csv = getAsAdmin("/reports/export?from=2001-04-01&to=2001-04-01&groupBy=DAY")
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Type", "text/csv;charset=UTF-8"))
                .andExpect(header().string("Content-Disposition",
                        containsString("bao-cao-he-thong_2001-04-01_2001-04-01.csv")))
                .andReturn().getResponse().getContentAsByteArray();
        assertEquals("\uFEFFKỳ,Người dùng mới,Số giao dịch,Tổng thu (VND),Tổng chi (VND)\r\n"
                + "2001-04-01,0,3,5000000000,70000\r\n", new String(csv, StandardCharsets.UTF_8));
    }
}
