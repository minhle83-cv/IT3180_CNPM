package com.fintrack.user;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.fintrack.common.config.AppProperties;
import com.fintrack.common.security.Role;
import com.fintrack.support.IntegrationTest;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

class AdminInitializerTest extends IntegrationTest {

    @Autowired private UserService userService;

    private void start(String email, String password) {
        new AdminInitializer(new AppProperties("", "", "", email, password), userService).run(null);
    }

    @Test
    void chiTaoQuanTriVienDauTien() {
        start("admin@example.com", "quantri123");
        start("admin2@example.com", "quantri123");
        assertEquals(Role.ADMIN, userService.findByEmail("admin@example.com").orElseThrow().getRole());
        assertTrue(userService.findByEmail("admin2@example.com").isEmpty());
    }

    @Test
    void thieuCauHinhThiBoQua_matKhauYeuThiBaoLoi() {
        start("admin@example.com", "");
        assertTrue(userService.findByEmail("admin@example.com").isEmpty());
        assertThrows(IllegalStateException.class, () -> start("admin@example.com", "yeu"));
    }
}
