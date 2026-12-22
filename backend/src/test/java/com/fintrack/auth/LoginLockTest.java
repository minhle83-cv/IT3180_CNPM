package com.fintrack.auth;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fintrack.support.IntegrationTest;
import com.fintrack.user.UserService;
import java.util.Collections;
import java.util.concurrent.Callable;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/**
 * BR11. Chạy không có transaction bao ngoài, giống hệt lúc chạy thật: nếu ai đó gắn @Transactional
 * vào AuthService.login thì bộ đếm bị rollback và các test này hỏng.
 */
@Transactional(propagation = Propagation.NOT_SUPPORTED)
class LoginLockTest extends IntegrationTest {

    private static final String EMAIL = "khoa-tam@example.com";
    private static final String PASSWORD = "matkhau123";

    @Autowired private UserService userService;
    private long userId;

    @BeforeEach
    void createAccount() {
        deleteAccount();
        userId = userService.create(EMAIL, PASSWORD, "An").getId();
    }

    @AfterEach
    void deleteAccount() {
        jdbc.update("DELETE FROM users WHERE email = ?", EMAIL);
    }

    private ResultActions login(String password) throws Exception {
        return mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON).content("""
                {"email": "%s", "password": "%s"}""".formatted(EMAIL, password)));
    }

    private void failTimes(int times) throws Exception {
        for (int i = 0; i < times; i++) {
            login("saimatkhau1").andExpect(status().isUnauthorized());
        }
    }

    /** Lùi thời điểm hết khóa để giả lập đã trôi qua chừng đó phút. */
    private void passMinutes(int minutes) {
        jdbc.update("UPDATE users SET locked_until = locked_until - INTERVAL ? MINUTE WHERE id = ?", minutes, userId);
    }

    @Test
    void sai5Lan_nhapDungVanBiChan_sau15PhutVaoDuoc() throws Exception {
        failTimes(5);
        login(PASSWORD)
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("LOGIN_TEMP_LOCKED"));

        passMinutes(14);
        login(PASSWORD).andExpect(status().isForbidden());

        passMinutes(1);
        login(PASSWORD).andExpect(status().isOk());
    }

    @Test
    void sai4LanRoiDung_boDemVe0() throws Exception {
        failTimes(4);
        login(PASSWORD).andExpect(status().isOk());
        failTimes(4);
        login(PASSWORD).andExpect(status().isOk());
    }

    @Test
    void hetKhoa_phaiSaiDu5LanNuaMoiKhoaLai() throws Exception {
        failTimes(5);
        passMinutes(15);
        failTimes(4);
        login(PASSWORD).andExpect(status().isOk());
    }

    /** Thử lại lúc đang khóa không làm thời gian khóa kéo dài thêm. */
    @Test
    void dangKhoaMaThuTiep_khongGiaHanKhoa() throws Exception {
        failTimes(5);
        String before = lockedUntil();
        login("saimatkhau1").andExpect(status().isForbidden());
        userService.recordFailedLogin(userId);
        assertEquals(before, lockedUntil());
    }

    @Test
    void saiDongThoi_khongDemSot() throws Exception {
        Callable<Void> attempt = () -> {
            userService.recordFailedLogin(userId);
            return null;
        };
        try (var pool = Executors.newFixedThreadPool(4)) {
            for (Future<Void> result : pool.invokeAll(Collections.nCopies(4, attempt))) {
                result.get();
            }
        }
        assertEquals(4, jdbc.queryForObject("SELECT failed_login_count FROM users WHERE id = ?", Integer.class, userId));
    }

    private String lockedUntil() {
        return jdbc.queryForObject("SELECT CAST(locked_until AS CHAR) FROM users WHERE id = ?", String.class, userId);
    }
}
