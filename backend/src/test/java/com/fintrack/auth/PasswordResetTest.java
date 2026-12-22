package com.fintrack.auth;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fintrack.common.security.UserStatus;
import com.fintrack.support.IntegrationTest;
import com.fintrack.user.User;
import com.fintrack.user.UserService;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.test.context.event.ApplicationEvents;
import org.springframework.test.context.event.RecordApplicationEvents;
import org.springframework.test.web.servlet.ResultActions;

@RecordApplicationEvents
class PasswordResetTest extends IntegrationTest {

    @Autowired private UserService userService;
    @Autowired private PasswordResetTokenRepository tokenRepository;
    @Autowired private ApplicationEvents events;
    private User user;

    @BeforeEach
    void createAccount() {
        user = userService.create("an@example.com", "matkhau123", "An");
    }

    private ResultActions postJson(String path, String json) throws Exception {
        return mvc.perform(post("/api/auth" + path).contentType(MediaType.APPLICATION_JSON).content(json));
    }

    private String forgot(String email) throws Exception {
        return postJson("/forgot-password", "{\"email\": \"%s\"}".formatted(email))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
    }

    private ResultActions reset(String token, String password) throws Exception {
        return postJson("/reset-password", """
                {"token": "%s", "newPassword": "%s"}""".formatted(token, password));
    }

    private ResultActions login(String password) throws Exception {
        return postJson("/login", """
                {"email": "an@example.com", "password": "%s"}""".formatted(password));
    }

    private List<String> sentTokens() {
        return events.stream(PasswordResetRequested.class).map(PasswordResetRequested::token).toList();
    }

    private void expectInvalid(ResultActions result) throws Exception {
        result.andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("RESET_TOKEN_INVALID"));
    }

    @Test
    void datLaiMatKhau_linkChiDungMotLan_tokenDangNhapCuHetHieuLuc() throws Exception {
        String oldSession = bearer(user);
        forgot("AN@example.com");
        String token = sentTokens().getFirst();

        reset(token, "matkhaumoi456").andExpect(status().isOk());
        login("matkhau123").andExpect(status().isUnauthorized());
        login("matkhaumoi456").andExpect(status().isOk());
        mvc.perform(get("/api/me").header("Authorization", oldSession)).andExpect(status().isUnauthorized());

        expectInvalid(reset(token, "matkhaukhac789"));
        login("matkhaumoi456").andExpect(status().isOk());
    }

    @Test
    void csdlChiLuuBanBam() throws Exception {
        forgot("an@example.com");
        String token = sentTokens().getFirst();
        String stored = tokenRepository.findAll().getFirst().getTokenHash();
        assertNotEquals(token, stored);
        assertEquals(PasswordResetService.hash(token), stored);
    }

    @Test
    void emailKhongTonTaiHoacBiKhoa_traLoiGiongHet_khongGuiThu() throws Exception {
        String known = forgot("an@example.com");
        assertEquals(known, forgot("khongco@example.com"));
        user.setStatus(UserStatus.LOCKED);
        assertEquals(known, forgot("an@example.com"));
        assertEquals(1, sentTokens().size());
    }

    @Test
    void linkHetHanSau30Phut() throws Exception {
        forgot("an@example.com");
        PasswordResetToken entity = tokenRepository.findAll().getFirst();
        long minutes = Duration.between(Instant.now(), entity.getExpiresAt()).toMinutes();
        assertEquals(29, minutes);

        entity.setExpiresAt(Instant.now().minusSeconds(1));
        expectInvalid(reset(sentTokens().getFirst(), "matkhaumoi456"));
        login("matkhau123").andExpect(status().isOk());
    }

    @Test
    void yeuCauLanHai_linkDauHetHieuLuc() throws Exception {
        forgot("an@example.com");
        forgot("an@example.com");
        expectInvalid(reset(sentTokens().get(0), "matkhaumoi456"));
        reset(sentTokens().get(1), "matkhaumoi456").andExpect(status().isOk());
    }

    @Test
    void duLieuSai_tra400_tokenBiaDat_tra409() throws Exception {
        expectInvalid(reset("bia-dat", "matkhaumoi456"));
        forgot("an@example.com");
        reset(sentTokens().getFirst(), "yeu")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.newPassword").exists());
        postJson("/forgot-password", "{\"email\": \"sai\"}").andExpect(status().isBadRequest());
    }

    /** Quên mật khẩu là lối ra cho người vừa bị khóa tạm vì nhập sai 5 lần. */
    @Test
    void dangBiKhoaTam_datLaiXongVaoDuocNgay() throws Exception {
        for (int i = 0; i < 5; i++) {
            userService.recordFailedLogin(user.getId());
        }
        login("matkhau123").andExpect(status().isForbidden());
        forgot("an@example.com");
        reset(sentTokens().getFirst(), "matkhaumoi456").andExpect(status().isOk());
        login("matkhaumoi456").andExpect(status().isOk());
    }
}
