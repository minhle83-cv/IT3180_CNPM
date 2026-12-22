package com.fintrack.admin;

import com.fintrack.admin.dto.AdminUserDetailResponse;
import com.fintrack.admin.dto.AdminUserResponse;
import com.fintrack.admin.dto.UpdateUserStatusRequest;
import com.fintrack.common.dto.ApiResponse;
import com.fintrack.common.dto.PageResponse;
import com.fintrack.common.security.UserStatus;
import com.fintrack.transaction.TransactionQueryService;
import com.fintrack.user.User;
import com.fintrack.user.UserService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** UC12. Quyền ADMIN được chặn sẵn ở SecurityConfig cho mọi đường dẫn /api/admin/**. */
@RestController
@RequestMapping("/api/admin/users")
public class AdminUserController {

    private static final Sort NEWEST_FIRST = Sort.by(Sort.Direction.DESC, "createdAt", "id");

    private final UserService userService;
    private final TransactionQueryService transactionQueryService;

    public AdminUserController(UserService userService, TransactionQueryService transactionQueryService) {
        this.userService = userService;
        this.transactionQueryService = transactionQueryService;
    }

    @GetMapping
    public ApiResponse<PageResponse<AdminUserResponse>> search(
            @RequestParam(defaultValue = "") String q,
            @RequestParam(required = false) UserStatus status,
            @RequestParam(defaultValue = "0") @Min(value = 0, message = "Trang bắt đầu từ 0") int page,
            @RequestParam(defaultValue = "20")
            @Min(value = 1, message = "Mỗi trang từ 1 đến 100 dòng")
            @Max(value = 100, message = "Mỗi trang từ 1 đến 100 dòng")
            int size) {
        var users = userService.search(q, status, PageRequest.of(page, size, NEWEST_FIRST));
        return ApiResponse.of(PageResponse.from(users, AdminUserResponse::from));
    }

    @GetMapping("/{id}")
    public ApiResponse<AdminUserDetailResponse> get(@PathVariable long id) {
        return ApiResponse.of(detail(userService.getById(id)));
    }

    @PatchMapping("/{id}/status")
    public ApiResponse<AdminUserDetailResponse> changeStatus(
            @PathVariable long id, @Valid @RequestBody UpdateUserStatusRequest request) {
        return ApiResponse.of(detail(userService.changeStatus(id, UserStatus.valueOf(request.status()))));
    }

    /** Xóa mềm: dữ liệu vẫn còn để số liệu tổng hợp không bị sai. */
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable long id) {
        userService.changeStatus(id, UserStatus.DELETED);
    }

    private AdminUserDetailResponse detail(User user) {
        return AdminUserDetailResponse.from(
                user,
                transactionQueryService.countByUser(user.getId()),
                transactionQueryService.lastActivity(user.getId()).orElse(null));
    }
}
