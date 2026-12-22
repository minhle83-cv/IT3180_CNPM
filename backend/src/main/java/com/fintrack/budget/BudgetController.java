package com.fintrack.budget;

import com.fintrack.budget.dto.BudgetRequests;
import com.fintrack.budget.dto.BudgetResponse;
import com.fintrack.common.dto.ApiResponse;
import com.fintrack.common.security.AuthUser;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import java.time.YearMonth;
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
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/budgets")
public class BudgetController {

    private final BudgetService service;

    public BudgetController(BudgetService service) {
        this.service = service;
    }

    @GetMapping
    public ApiResponse<List<BudgetResponse>> list(
            @AuthenticationPrincipal AuthUser user,
            @RequestParam @Min(value = 1, message = "Tháng phải từ 1 đến 12")
            @Max(value = 12, message = "Tháng phải từ 1 đến 12") int month,
            @RequestParam @Min(value = 1, message = "Năm phải từ 1 đến 9999")
            @Max(value = BudgetRequests.MAX_YEAR, message = "Năm phải từ 1 đến 9999") int year) {
        return ApiResponse.of(service.list(user.id(), YearMonth.of(year, month)));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<BudgetResponse.Change> create(
            @AuthenticationPrincipal AuthUser user, @Valid @RequestBody BudgetRequests.Create request) {
        YearMonth period = YearMonth.of(request.year().intValueExact(), request.month().intValueExact());
        Long categoryId = request.categoryId() == null ? null : request.categoryId().longValueExact();
        return ApiResponse.of(service.create(user.id(), period, categoryId, request.limitAmount().longValueExact()));
    }

    @PutMapping("/{id}")
    public ApiResponse<BudgetResponse.Change> update(
            @AuthenticationPrincipal AuthUser user, @PathVariable long id,
            @Valid @RequestBody BudgetRequests.Update request) {
        return ApiResponse.of(service.update(user.id(), id, request.limitAmount().longValueExact()));
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@AuthenticationPrincipal AuthUser user, @PathVariable long id) {
        service.delete(user.id(), id);
    }

    @PostMapping("/copy")
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<BudgetResponse.Copy> copy(
            @AuthenticationPrincipal AuthUser user, @Valid @RequestBody BudgetRequests.Copy request) {
        YearMonth period = YearMonth.of(request.year().intValueExact(), request.month().intValueExact());
        return ApiResponse.of(service.copy(user.id(), period));
    }
}
