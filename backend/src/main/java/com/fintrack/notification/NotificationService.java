package com.fintrack.notification;

import org.springframework.stereotype.Service;

@Service
public class NotificationService {

    /** Chạy trong transaction của bên gọi. */
    public void create(long userId, NotificationType type, String message) {
        throw new UnsupportedOperationException("Chưa viết: Đạt phụ trách");
    }
}
