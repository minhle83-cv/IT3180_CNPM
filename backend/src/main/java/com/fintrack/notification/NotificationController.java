package com.fintrack.notification;

import com.fintrack.common.dto.ApiResponse;
import com.fintrack.common.dto.PageResponse;
import com.fintrack.common.security.AuthUser;
import com.fintrack.notification.dto.NotificationResponse;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    private final NotificationService service;

    public NotificationController(NotificationService service) {
        this.service = service;
    }

    @GetMapping
    public ApiResponse<PageResponse<NotificationResponse>> list(
            @AuthenticationPrincipal AuthUser user,
            @RequestParam(defaultValue = "false") boolean unreadOnly,
            @RequestParam(defaultValue = "0") @Min(value = 0, message = "Trang phải từ 0") int page,
            @RequestParam(defaultValue = "20")
            @Min(value = 1, message = "Kích thước trang phải từ 1")
            @Max(value = 100, message = "Kích thước trang tối đa là 100") int size) {
        return ApiResponse.of(service.list(user.id(), unreadOnly, page, size));
    }

    @GetMapping("/unread-count")
    public ApiResponse<UnreadCount> unreadCount(@AuthenticationPrincipal AuthUser user) {
        return ApiResponse.of(new UnreadCount(service.unreadCount(user.id())));
    }

    @PatchMapping("/{id}/read")
    public ApiResponse<NotificationResponse> markRead(
            @AuthenticationPrincipal AuthUser user, @PathVariable long id) {
        return ApiResponse.of(service.markRead(user.id(), id));
    }

    @PatchMapping("/read-all")
    public ApiResponse<ReadAllResult> markAllRead(@AuthenticationPrincipal AuthUser user) {
        return ApiResponse.of(new ReadAllResult(service.markAllRead(user.id())));
    }

    public record UnreadCount(long count) {}

    public record ReadAllResult(int updated) {}
}
