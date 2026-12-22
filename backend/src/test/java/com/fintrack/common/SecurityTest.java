package com.fintrack.common;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fintrack.common.security.Role;
import com.fintrack.common.security.UserStatus;
import com.fintrack.support.IntegrationTest;
import com.fintrack.user.User;
import org.junit.jupiter.api.Test;

/** Các cổng 1 đến 4 ở ARCHITECTURE.md mục 7. */
class SecurityTest extends IntegrationTest {

    private static final String ANY = "/api/khong-ton-tai";
    private static final String ADMIN = "/api/admin/khong-ton-tai";

    @Test
    void khongCoToken_tra401() throws Exception {
        mvc.perform(get(ANY))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("UNAUTHENTICATED"))
                .andExpect(jsonPath("$.message").value("Bạn cần đăng nhập"));
    }

    @Test
    void tokenSai_tra401() throws Exception {
        mvc.perform(get(ANY).header("Authorization", "Bearer sai"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("TOKEN_INVALID"));
    }

    @Test
    void tokenCuSauKhiDoiMatKhau_tra401() throws Exception {
        User user = createUser("a@example.com");
        String oldToken = bearer(user);
        user.setTokenVersion(1);
        mvc.perform(get(ANY).header("Authorization", oldToken))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("TOKEN_INVALID"));
    }

    @Test
    void taiKhoanBiKhoa_tra403() throws Exception {
        User user = createUser("a@example.com");
        user.setStatus(UserStatus.LOCKED);
        mvc.perform(get(ANY).header("Authorization", bearer(user)))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("ACCOUNT_LOCKED"));
    }

    @Test
    void nguoiDungThuongVaoTrangQuanTri_tra403() throws Exception {
        mvc.perform(get(ADMIN).header("Authorization", bearer(createUser("a@example.com"))))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("FORBIDDEN"));
    }

    @Test
    void hopLe_diQuaCacCong() throws Exception {
        mvc.perform(get(ANY).header("Authorization", bearer(createUser("a@example.com"))))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("NOT_FOUND"));
        mvc.perform(get(ADMIN).header("Authorization", bearer(createUser("b@example.com", Role.ADMIN))))
                .andExpect(status().isNotFound());
    }
}
