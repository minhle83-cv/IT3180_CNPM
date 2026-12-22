package com.fintrack.saving;

import com.fintrack.common.dto.ApiResponse;
import com.fintrack.common.security.AuthUser;
import com.fintrack.saving.dto.DepositRequest;
import com.fintrack.saving.dto.DepositResult;
import com.fintrack.saving.dto.GoalDetailResponse;
import com.fintrack.saving.dto.GoalRequest;
import com.fintrack.saving.dto.GoalResponse;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** API mục tiêu tiết kiệm, docs/api.md mục 9. */
@RestController
@RequestMapping("/api/goals")
public class SavingGoalController {

    private final SavingGoalService goalService;

    public SavingGoalController(SavingGoalService goalService) {
        this.goalService = goalService;
    }

    @GetMapping
    public ApiResponse<List<GoalResponse>> list(@AuthenticationPrincipal AuthUser user) {
        return ApiResponse.of(goalService.list(user.id()));
    }

    @GetMapping("/{id}")
    public ApiResponse<GoalDetailResponse> get(@AuthenticationPrincipal AuthUser user, @PathVariable long id) {
        return ApiResponse.of(goalService.get(user.id(), id));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<GoalResponse> create(
            @AuthenticationPrincipal AuthUser user, @Valid @RequestBody GoalRequest request) {
        return ApiResponse.of(goalService.create(user.id(), request));
    }

    @PutMapping("/{id}")
    public ApiResponse<GoalResponse> update(
            @AuthenticationPrincipal AuthUser user, @PathVariable long id, @Valid @RequestBody GoalRequest request) {
        return ApiResponse.of(goalService.update(user.id(), id, request));
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@AuthenticationPrincipal AuthUser user, @PathVariable long id) {
        goalService.delete(user.id(), id);
    }

    @PostMapping("/{id}/deposits")
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<DepositResult> deposit(
            @AuthenticationPrincipal AuthUser user, @PathVariable long id, @Valid @RequestBody DepositRequest request) {
        return ApiResponse.of(goalService.deposit(user.id(), id, request));
    }
}
