package com.fintrack.user;

import com.fintrack.common.config.AppProperties;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;

/** Tạo quản trị viên đầu tiên từ ADMIN_EMAIL và ADMIN_PASSWORD khi hệ thống chưa có ai là ADMIN. */
@Component
class AdminInitializer implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(AdminInitializer.class);

    private final AppProperties properties;
    private final UserService userService;

    AdminInitializer(AppProperties properties, UserService userService) {
        this.properties = properties;
        this.userService = userService;
    }

    @Override
    public void run(ApplicationArguments args) {
        String email = properties.adminEmail();
        String password = properties.adminPassword();
        if (email == null || email.isBlank() || password == null || password.isBlank()) {
            log.info("Bỏ qua tạo quản trị viên: ADMIN_EMAIL hoặc ADMIN_PASSWORD đang trống");
            return;
        }
        if (!password.matches(ValidPassword.REGEX)) {
            throw new IllegalStateException("ADMIN_PASSWORD chưa hợp lệ. " + ValidPassword.MESSAGE);
        }
        if (userService.createFirstAdmin(email, password)) {
            log.info("Đã tạo quản trị viên đầu tiên");
        } else {
            log.info("Hệ thống đã có quản trị viên, không dùng ADMIN_EMAIL");
        }
    }
}
