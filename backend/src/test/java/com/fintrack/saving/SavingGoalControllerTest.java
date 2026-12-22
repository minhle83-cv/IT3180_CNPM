package com.fintrack.saving;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.contains;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fintrack.common.config.AppProperties;
import com.fintrack.common.security.JwtService;
import com.fintrack.notification.NotificationService;
import com.fintrack.notification.NotificationType;
import com.fintrack.support.IntegrationTest;
import com.fintrack.user.User;
import jakarta.persistence.EntityManager;
import java.time.Clock;
import java.time.LocalDate;
import java.time.ZoneId;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Primary;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.ResultActions;

/** UC10: thêm, sửa, xóa, xem mục tiêu và nạp tiền. Hôm nay cố định là 15/11/2026. */
class SavingGoalControllerTest extends IntegrationTest {

    static final LocalDate TODAY = LocalDate.of(2026, 11, 15);

    @TestConfiguration
    static class FixedClock {
        @Bean
        @Primary
        Clock fixedClock() {
            ZoneId zone = ZoneId.of("Asia/Ho_Chi_Minh");
            return Clock.fixed(TODAY.atStartOfDay(zone).toInstant(), zone);
        }
    }

    @Autowired private AppProperties appProperties;
    @Autowired private EntityManager entityManager;
    @MockitoBean private NotificationService notificationService;

    private User userA;
    private User userB;

    @BeforeEach
    void setUp() {
        userA = createUser("a@example.com");
        userB = createUser("b@example.com");
    }

    /** Clock của test đứng yên nhưng hạn token được kiểm tra theo giờ thật, nên cấp token bằng giờ thật. */
    @Override
    protected String bearer(User user) {
        JwtService realTimeJwt = new JwtService(appProperties, Clock.systemUTC());
        return "Bearer " + realTimeJwt.issue(user.getId(), user.getRole(), user.getTokenVersion());
    }

    private static String body(String name, long target, LocalDate deadline) {
        return "{\"name\":\"" + name + "\",\"targetAmount\":" + target + ",\"deadline\":\"" + deadline + "\"}";
    }

    private long insertGoal(User user, long target, long current, LocalDate deadline) {
        jdbc.update(
                "INSERT INTO saving_goals (user_id, name, target_amount, current_amount, deadline) VALUES (?, ?, ?, ?, ?)",
                user.getId(), "Mua laptop", target, current, deadline);
        return jdbc.queryForObject("SELECT MAX(id) FROM saving_goals WHERE user_id = ?", Long.class, user.getId());
    }

    @Test
    void taoMucTieu_tra201VaGoiYMoiThang() throws Exception {
        mvc.perform(post("/api/goals").header("Authorization", bearer(userA))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body("  Du lịch Đà Nẵng ", 9_000_000, TODAY.plusMonths(6))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.id").isNumber())
                .andExpect(jsonPath("$.data.name").value("Du lịch Đà Nẵng"))
                .andExpect(jsonPath("$.data.targetAmount").value(9_000_000))
                .andExpect(jsonPath("$.data.currentAmount").value(0))
                .andExpect(jsonPath("$.data.remaining").value(9_000_000))
                .andExpect(jsonPath("$.data.percent").value(0))
                .andExpect(jsonPath("$.data.deadline").value(TODAY.plusMonths(6).toString()))
                .andExpect(jsonPath("$.data.status").value("IN_PROGRESS"))
                .andExpect(jsonPath("$.data.monthlySuggestion").value(1_500_000));
    }

    @Test
    void taoMucTieu_hanLaHomNay_tra400() throws Exception {
        mvc.perform(post("/api/goals").header("Authorization", bearer(userA))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body("Quỹ", 1_000_000, TODAY)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"));
    }

    @Test
    void taoMucTieu_duLieuSai_tra400KemLoiTungTruong() throws Exception {
        mvc.perform(post("/api/goals").header("Authorization", bearer(userA))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"\",\"targetAmount\":0}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.errors.name").exists())
                .andExpect(jsonPath("$.errors.targetAmount").exists())
                .andExpect(jsonPath("$.errors.deadline").exists());
    }

    @Test
    void danhSach_chiCoMucTieuCuaMinh() throws Exception {
        insertGoal(userA, 1_000_000, 0, TODAY.plusMonths(1));
        insertGoal(userB, 2_000_000, 0, TODAY.plusMonths(1));
        mvc.perform(get("/api/goals").header("Authorization", bearer(userA)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.length()").value(1))
                .andExpect(jsonPath("$.data[0].targetAmount").value(1_000_000));
    }

    @Test
    void quaHanChuaDu_hienOverdueDuCotStatusChuaCapNhat() throws Exception {
        long id = insertGoal(userA, 1_000_000, 200_000, TODAY.minusDays(1));
        mvc.perform(get("/api/goals/" + id).header("Authorization", bearer(userA)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("OVERDUE"))
                .andExpect(jsonPath("$.data.monthlySuggestion").value(800_000));
    }

    @Test
    void chiTiet_coLichSuNapMoiNhatTruoc() throws Exception {
        long id = insertGoal(userA, 1_000_000, 300_000, TODAY.plusMonths(2));
        jdbc.update("INSERT INTO saving_deposits (goal_id, amount, deposit_date) VALUES (?, ?, ?)",
                id, 100_000, TODAY.minusDays(5));
        jdbc.update("INSERT INTO saving_deposits (goal_id, amount, deposit_date) VALUES (?, ?, ?)",
                id, 200_000, TODAY.minusDays(1));
        mvc.perform(get("/api/goals/" + id).header("Authorization", bearer(userA)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.percent").value(30))
                .andExpect(jsonPath("$.data.deposits.length()").value(2))
                .andExpect(jsonPath("$.data.deposits[0].amount").value(200_000))
                .andExpect(jsonPath("$.data.deposits[0].depositDate").value(TODAY.minusDays(1).toString()));
    }

    @Test
    void suaMucTieu_tinhLaiTrangThai() throws Exception {
        long id = insertGoal(userA, 5_000_000, 3_000_000, TODAY.plusMonths(3));
        mvc.perform(put("/api/goals/" + id).header("Authorization", bearer(userA))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body("Mua xe", 3_000_000, TODAY.plusMonths(4))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.name").value("Mua xe"))
                .andExpect(jsonPath("$.data.status").value("COMPLETED"))
                .andExpect(jsonPath("$.data.monthlySuggestion").value(0));
        entityManager.flush(); // test chưa commit nên phải đẩy thay đổi xuống CSDL trước khi đọc bằng JDBC
        assertThat(jdbc.queryForObject("SELECT status FROM saving_goals WHERE id = ?", String.class, id))
                .isEqualTo("COMPLETED");
        verify(notificationService)
                .create(eq(userA.getId()), eq(NotificationType.GOAL_COMPLETED), contains("Mua xe"));
    }

    @Test
    void suaMucTieuDaHoanThanh_khongBaoLai() throws Exception {
        long id = insertGoal(userA, 1_000_000, 1_000_000, TODAY.plusMonths(3));
        mvc.perform(put("/api/goals/" + id).header("Authorization", bearer(userA))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body("Tên khác", 1_000_000, TODAY.plusMonths(3))))
                .andExpect(status().isOk());
        verifyNoNotification();
    }

    private ResultActions deposit(User user, long goalId, long amount, String date) throws Exception {
        return mvc.perform(post("/api/goals/" + goalId + "/deposits").header("Authorization", bearer(user))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"amount\":" + amount + ",\"depositDate\":\"" + date + "\"}"));
    }

    private void verifyNoNotification() {
        verify(notificationService, never()).create(anyLong(), any(), any());
    }

    private long depositCount(long goalId) {
        entityManager.flush();
        return jdbc.queryForObject("SELECT COUNT(*) FROM saving_deposits WHERE goal_id = ?", Long.class, goalId);
    }

    @Test
    void napTien_chuaDu_congTienVaChuaBao() throws Exception {
        long id = insertGoal(userA, 1_000_000, 0, TODAY.plusMonths(2));
        deposit(userA, id, 400_000, TODAY.toString())
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.justCompleted").value(false))
                .andExpect(jsonPath("$.data.goal.currentAmount").value(400_000))
                .andExpect(jsonPath("$.data.goal.remaining").value(600_000))
                .andExpect(jsonPath("$.data.goal.status").value("IN_PROGRESS"))
                .andExpect(jsonPath("$.data.goal.monthlySuggestion").value(300_000));
        assertThat(depositCount(id)).isEqualTo(1);
        verifyNoNotification();
    }

    @Test
    void napVuotSoConThieu_hoanThanhVaTaoThongBao() throws Exception {
        long id = insertGoal(userA, 1_000_000, 900_000, TODAY.minusDays(3));
        deposit(userA, id, 250_000, TODAY.toString())
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.justCompleted").value(true))
                .andExpect(jsonPath("$.data.goal.currentAmount").value(1_150_000))
                .andExpect(jsonPath("$.data.goal.status").value("COMPLETED"));
        verify(notificationService)
                .create(eq(userA.getId()), eq(NotificationType.GOAL_COMPLETED), contains("Mua laptop"));
    }

    @Test
    void napVaoMucTieuDaXong_tra409() throws Exception {
        long id = insertGoal(userA, 1_000_000, 1_000_000, TODAY.plusMonths(2));
        deposit(userA, id, 1, TODAY.toString())
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("GOAL_COMPLETED"));
        assertThat(depositCount(id)).isZero();
        verifyNoNotification();
    }

    @Test
    void napTien_duLieuSai_tra400KemLoiTungTruong() throws Exception {
        long id = insertGoal(userA, 1_000_000, 0, TODAY.plusMonths(2));
        deposit(userA, id, 0, "2999-01-01")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.errors.amount").exists())
                .andExpect(jsonPath("$.errors.depositDate").exists());
        assertThat(depositCount(id)).isZero();
    }

    @Test
    void nguoiDungBNapVaoMucTieuCuaA_tra404() throws Exception {
        long id = insertGoal(userA, 1_000_000, 0, TODAY.plusMonths(2));
        deposit(userB, id, 100_000, TODAY.toString())
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("NOT_FOUND"));
        assertThat(depositCount(id)).isZero();
    }

    @Test
    void xoaMucTieu_xoaCaLichSuNap() throws Exception {
        long id = insertGoal(userA, 1_000_000, 100_000, TODAY.plusMonths(2));
        jdbc.update("INSERT INTO saving_deposits (goal_id, amount, deposit_date) VALUES (?, ?, ?)",
                id, 100_000, TODAY);
        mvc.perform(delete("/api/goals/" + id).header("Authorization", bearer(userA)))
                .andExpect(status().isNoContent());
        entityManager.flush();
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM saving_goals WHERE id = ?", Long.class, id)).isZero();
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM saving_deposits WHERE goal_id = ?", Long.class, id))
                .isZero();
    }

    @Test
    void nguoiDungBTruyCapMucTieuCuaA_tra404() throws Exception {
        long id = insertGoal(userA, 1_000_000, 0, TODAY.plusMonths(2));
        String tokenB = bearer(userB);
        mvc.perform(get("/api/goals/" + id).header("Authorization", tokenB))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("NOT_FOUND"));
        mvc.perform(put("/api/goals/" + id).header("Authorization", tokenB)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body("Chiếm", 1, TODAY.plusMonths(1))))
                .andExpect(status().isNotFound());
        mvc.perform(delete("/api/goals/" + id).header("Authorization", tokenB))
                .andExpect(status().isNotFound());
        entityManager.flush();
        assertThat(jdbc.queryForObject("SELECT name FROM saving_goals WHERE id = ?", String.class, id))
                .isEqualTo("Mua laptop");
    }
}
