package com.fintrack.common.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

/** Cấu hình riêng của ứng dụng, lấy từ nhóm "app" trong application.yml. */
@ConfigurationProperties("app")
public record AppProperties(String jwtSecret, String baseUrl, String mailFrom, String adminEmail, String adminPassword) {}
