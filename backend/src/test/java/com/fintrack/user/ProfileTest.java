package com.fintrack.user;

import static org.hamcrest.Matchers.containsString;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fintrack.support.IntegrationTest;
import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.ResultActions;

class ProfileTest extends IntegrationTest {

    @Autowired private UserService userService;
    private User me;
    private String token;

    @BeforeEach
    void createMe() {
        me = userService.create("an@example.com", "matkhau123", "An");
        token = bearer(me);
    }

    private ResultActions getMe(String authorization) throws Exception {
        return mvc.perform(get("/api/me").header("Authorization", authorization));
    }

    private ResultActions putJson(String url, String json) throws Exception {
        return mvc.perform(put(url).header("Authorization", token)
                .contentType(MediaType.APPLICATION_JSON).content(json));
    }

    private ResultActions login(String password) throws Exception {
        return mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON).content("""
                {"email": "an@example.com", "password": "%s"}""".formatted(password)));
    }

    @Test
    void xemHoSo_chuaDangNhapThi401() throws Exception {
        getMe(token)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.email").value("an@example.com"))
                .andExpect(jsonPath("$.data.passwordHash").doesNotExist());
        mvc.perform(get("/api/me")).andExpect(status().isUnauthorized());
    }

    /** BR08: gửi kèm id hay vai trò cũng không đụng được tới tài khoản khác hoặc quyền của mình. */
    @Test
    void suaHoSo_chiDoiCuaMinh() throws Exception {
        User other = createUser("binh@example.com");
        putJson("/api/me", """
                {"id": %d, "role": "ADMIN", "fullName": " Nguyễn An ", "alertThreshold": 70}""".formatted(other.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.id").value(me.getId()))
                .andExpect(jsonPath("$.data.fullName").value("Nguyễn An"))
                .andExpect(jsonPath("$.data.role").value("USER"));
        getMe(token).andExpect(jsonPath("$.data.alertThreshold").value(70));
        getMe(bearer(other)).andExpect(jsonPath("$.data.fullName").value("Người dùng thử"));
        assertEquals(70, userService.getAlertThreshold(me.getId()));
    }

    @ParameterizedTest
    @ValueSource(strings = {"0", "100", "null", "\"abc\""})
    void nguongCanhBaoSai_tra400(String threshold) throws Exception {
        putJson("/api/me", """
                {"fullName": "An", "alertThreshold": %s}""".formatted(threshold))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"));
    }

    @Test
    void doiMatKhau_tokenCuHetHieuLuc_tokenMoiDungDuoc() throws Exception {
        String body = putJson("/api/me/password", """
                {"currentPassword": "matkhau123", "newPassword": "matkhaumoi456"}""")
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();

        getMe(token)
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("TOKEN_INVALID"));
        String newToken = JsonPath.read(body, "$.data.token");
        getMe("Bearer " + newToken).andExpect(status().isOk());
        login("matkhau123").andExpect(status().isUnauthorized());
        login("matkhaumoi456").andExpect(status().isOk());
    }

    @Test
    void doiMatKhauSai_khongThayDoiGi() throws Exception {
        putJson("/api/me/password", """
                {"currentPassword": "saimatkhau1", "newPassword": "matkhaumoi456"}""")
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("WRONG_PASSWORD"));
        putJson("/api/me/password", """
                {"currentPassword": "matkhau123", "newPassword": "yeu"}""")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.newPassword").value(containsString("8–64 ký tự")));
        getMe(token).andExpect(status().isOk());
        login("matkhau123").andExpect(status().isOk());
    }
}
