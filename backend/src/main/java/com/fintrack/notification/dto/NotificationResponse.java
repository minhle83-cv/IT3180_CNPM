package com.fintrack.notification.dto;

import com.fintrack.notification.Notification;
import com.fintrack.notification.NotificationType;
import java.time.Instant;

public record NotificationResponse(long id, NotificationType type, String message, boolean read, Instant createdAt) {

    public static NotificationResponse from(Notification notification) {
        return new NotificationResponse(
                notification.getId(),
                notification.getType(),
                notification.getMessage(),
                notification.isRead(),
                notification.getCreatedAt());
    }
}
