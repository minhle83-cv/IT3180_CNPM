package com.fintrack.admin;

import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.empty;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fintrack.common.security.Role;
import com.fintrack.common.security.UserStatus;
import com.fintrack.support.IntegrationTest;
import com.fintrack.transaction.TransactionQueryService;
import com.fintrack.user.User;
import java.time.LocalDate;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

class AdminUserTest extends IntegrationTest {

    @MockitoBean private TransactionQueryService transactionQueryService;
    private User admin;
    private User an;
    private User binh;

    @BeforeEach
    void createUsers() {
        admin = createUser("sep@example.com", Role.ADMIN);
        an = createUser("an@example.com");
        an.setFullName("Đặng Văn An");
        binh = createUser("binh_1@example.com");
        binh.setFullName("Trần Bình");
    }

    private ResultActions asAdmin(MockHttpServletRequestBuilder request) throws Exception {
        return mvc.perform(request.header("Authorization", bearer(admin)));
    }

    private ResultActions search(String q) throws Exception {
        return asAdmin(get("/api/admin/users").param("q", q)).andExpect(status().isOk());
    }

    private ResultActions setStatus(User user, String status) throws Exception {
        return asAdmin(patch("/api/admin/users/" + user.getId() + "/status")
                .contentType(MediaType.APPLICATION_JSON).content("{\"status\": \"%s\"}".formatted(status)));
    }

    @Test
    void nguoiDungThuong_bi403_taiKhoanKhongDoi() throws Exception {
        mvc.perform(get("/api/admin/users").header("Authorization", bearer(an)))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("FORBIDDEN"));
        mvc.perform(delete("/api/admin/users/" + binh.getId()).header("Authorization", bearer(an)))
                .andExpect(status().isForbidden());
        assertEquals(UserStatus.ACTIVE, binh.getStatus());
    }

    @Test
    void timTheoTenKhongDauHoacEmail_kyTuDacBietKhongPhaiDaiDien() throws Exception {
        search("dang van").andExpect(jsonPath("$.data.items[*].email").value(contains("an@example.com")));
        search(" BINH_1@ ").andExpect(jsonPath("$.data.items[*].email").value(contains("binh_1@example.com")));
        search("_").andExpect(jsonPath("$.data.items[*].email").value(contains("binh_1@example.com")));
        search("%").andExpect(jsonPath("$.data.items").value(empty()));
    }

    @Test
    void danhSach_moiNhatTruoc_phanTrang_khongLoMatKhau() throws Exception {
        asAdmin(get("/api/admin/users").param("size", "1").param("q", "example.com"))
                .andExpect(jsonPath("$.data.items[*].email").value(contains("binh_1@example.com")))
                .andExpect(jsonPath("$.data.items[0].passwordHash").doesNotExist())
                .andExpect(jsonPath("$.data.totalItems").value(3))
                .andExpect(jsonPath("$.data.totalPages").value(3));
    }

    @ParameterizedTest
    @ValueSource(strings = {"page=-1", "size=0", "size=101", "status=ABC"})
    void thamSoSai_tra400(String query) throws Exception {
        asAdmin(get("/api/admin/users?" + query))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"));
    }

    @Test
    void chiTiet_coSoGiaoDichVaNgayHoatDong() throws Exception {
        when(transactionQueryService.countByUser(an.getId())).thenReturn(7L);
        when(transactionQueryService.lastActivity(an.getId())).thenReturn(Optional.of(LocalDate.of(2026, 12, 20)));
        asAdmin(get("/api/admin/users/" + an.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.transactionCount").value(7))
                .andExpect(jsonPath("$.data.lastActivityDate").value("2026-12-20"));
        asAdmin(get("/api/admin/users/999999999")).andExpect(status().isNotFound());
    }

    @Test
    void khoa_tokenDangDungBiChanNgay_moKhoaThiVaoLaiDuoc() throws Exception {
        String session = bearer(an);
        setStatus(an, "LOCKED").andExpect(status().isOk()).andExpect(jsonPath("$.data.status").value("LOCKED"));
        mvc.perform(get("/api/me").header("Authorization", session))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("ACCOUNT_LOCKED"));
        setStatus(an, "ACTIVE").andExpect(status().isOk());
        mvc.perform(get("/api/me").header("Authorization", session)).andExpect(status().isOk());
    }

    @Test
    void xoaMem_anKhoiDanhSach_khongMoLaiDuoc() throws Exception {
        asAdmin(delete("/api/admin/users/" + an.getId())).andExpect(status().isNoContent());
        search("an@example").andExpect(jsonPath("$.data.items").value(empty()));
        asAdmin(get("/api/admin/users").param("status", "DELETED").param("q", "an@example"))
                .andExpect(jsonPath("$.data.items[*].status").value(contains("DELETED")));
        setStatus(an, "ACTIVE")
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("USER_DELETED"));
    }

    @Test
    void khongKhoaXoaDuocAdmin_khongXoaQuaPatch() throws Exception {
        setStatus(admin, "LOCKED")
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("CANNOT_MODIFY_ADMIN"));
        asAdmin(delete("/api/admin/users/" + admin.getId()))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("CANNOT_MODIFY_ADMIN"));
        setStatus(an, "DELETED").andExpect(status().isBadRequest()).andExpect(jsonPath("$.errors.status").exists());
    }
}
