package com.fintrack.auth;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.not;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fintrack.common.security.UserStatus;
import com.fintrack.support.IntegrationTest;
import com.fintrack.user.User;
import com.fintrack.user.UserService;
import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.ResultActions;

class AuthTest extends IntegrationTest {

    @Autowired private UserService userService;

    private ResultActions register(String email, String password, String fullName) throws Exception {
        return mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON).content("""
                {"email": "%s", "password": "%s", "fullName": "%s"}""".formatted(email, password, fullName)));
    }

    private ResultActions login(String email, String password) throws Exception {
        return mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON).content("""
                {"email": "%s", "password": "%s"}""".formatted(email, password)));
    }

    @Test
    void dangKy_taoTaiKhoanVaDungDuocTokenNgay() throws Exception {
        String body = register("An@Example.com", "matkhau123", "  Nguyễn Văn An ")
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.role").value("USER"))
                .andExpect(jsonPath("$.data.user.email").value("an@example.com"))
                .andExpect(jsonPath("$.data.user.fullName").value("Nguyễn Văn An"))
                .andExpect(jsonPath("$.data.user.alertThreshold").value(80))
                .andExpect(content().string(not(containsString("assword"))))
                .andReturn().getResponse().getContentAsString();

        String token = JsonPath.read(body, "$.data.token");
        mvc.perform(get("/api/khong-ton-tai").header("Authorization", "Bearer " + token))
                .andExpect(status().isNotFound());
        assertTrue(userService.findByEmail("an@example.com").orElseThrow().getPasswordHash().startsWith("$2"));
    }

    @Test
    void dangKyEmailDaCo_tra409_keCaKhacHoaThuong() throws Exception {
        register("an@example.com", "matkhau123", "An").andExpect(status().isCreated());
        register("AN@example.com", "matkhau456", "Bình")
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("EMAIL_EXISTS"));
    }

    @ParameterizedTest
    @ValueSource(strings = {"ngan1", "chicochu", "12345678", "có dấu 123", "co khoang trang1"})
    void dangKyMatKhauYeu_tra400(String password) throws Exception {
        register("an@example.com", password, "An")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.errors.password").value(containsString("8–64 ký tự")));
    }

    @Test
    void dangKyThieuDuLieu_baoLoiTungTruong() throws Exception {
        register("khong-phai-email", "matkhau123", " A ")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.email").value("Email chưa đúng định dạng"))
                .andExpect(jsonPath("$.errors.fullName").value("Họ tên cần 2–100 ký tự"));
        mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.length()").value(3));
    }

    /** Người đăng ký không tự phong mình làm quản trị viên được. */
    @Test
    void dangKyGuiKemVaiTro_vanLaNguoiDungThuong() throws Exception {
        mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON).content("""
                {"email": "an@example.com", "password": "matkhau123", "fullName": "An", "role": "ADMIN"}"""));
        login("an@example.com", "matkhau123").andExpect(jsonPath("$.data.role").value("USER"));
    }

    @Test
    void dangNhapDung_tra200_keCaKhiTrinhDuyetGuiTokenCu() throws Exception {
        register("an@example.com", "matkhau123", "An");
        login(" AN@example.com ", "matkhau123")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.token").isNotEmpty())
                .andExpect(jsonPath("$.data.user.email").value("an@example.com"));
        mvc.perform(post("/api/auth/login").header("Authorization", "Bearer het-han")
                        .contentType(MediaType.APPLICATION_JSON).content("""
                        {"email": "an@example.com", "password": "matkhau123"}"""))
                .andExpect(status().isOk());
    }

    @Test
    void saiMatKhauHoacEmailKhongTonTai_traCungMotLoi401() throws Exception {
        register("an@example.com", "matkhau123", "An");
        String wrongPassword = login("an@example.com", "saimatkhau1")
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("BAD_CREDENTIALS"))
                .andReturn().getResponse().getContentAsString();
        String unknownEmail = login("khongco@example.com", "matkhau123")
                .andExpect(status().isUnauthorized())
                .andReturn().getResponse().getContentAsString();
        assertEquals(wrongPassword, unknownEmail);
        login("an@example.com", "a".repeat(200)).andExpect(status().isUnauthorized());
    }

    @Test
    void taiKhoanBiKhoa_tra403_daXoa_tra401() throws Exception {
        register("an@example.com", "matkhau123", "An");
        User user = userService.findByEmail("an@example.com").orElseThrow();

        user.setStatus(UserStatus.LOCKED);
        login("an@example.com", "matkhau123")
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("ACCOUNT_LOCKED"));
        // Chưa nhập đúng mật khẩu thì không cho biết tài khoản đang bị khóa.
        login("an@example.com", "saimatkhau1").andExpect(status().isUnauthorized());

        user.setStatus(UserStatus.DELETED);
        login("an@example.com", "matkhau123")
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("BAD_CREDENTIALS"));
    }
}
