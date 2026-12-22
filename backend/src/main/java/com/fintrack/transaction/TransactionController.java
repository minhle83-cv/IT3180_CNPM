package com.fintrack.transaction;

import com.fintrack.common.dto.ApiResponse;
import com.fintrack.common.dto.TxnType;
import com.fintrack.common.security.AuthUser;
import com.fintrack.transaction.dto.TransactionChangeResponse;
import com.fintrack.transaction.dto.TransactionRequest;
import com.fintrack.transaction.dto.TransactionPage;
import com.fintrack.transaction.dto.TransactionResponse;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Positive;
import java.time.LocalDate;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.format.annotation.DateTimeFormat.ISO;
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
@RequestMapping("/api/transactions")
class TransactionController {
    private final TransactionService service;

    TransactionController(TransactionService service) {
        this.service = service;
    }

    @GetMapping
    ApiResponse<TransactionPage> list(
            @AuthenticationPrincipal AuthUser user,
            @RequestParam(required = false) @Min(1) @Max(12) Integer month,
            @RequestParam(required = false) @Min(1) @Max(9999) Integer year,
            @RequestParam(required = false) @DateTimeFormat(iso = ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = ISO.DATE) LocalDate to,
            @RequestParam(required = false) TxnType type,
            @RequestParam(required = false) @Positive Long categoryId,
            @RequestParam(required = false) String q,
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "20") @Min(1) @Max(100) int size) {
        var filter = new TransactionFilter(month, year, from, to, type, categoryId, q);
        return ApiResponse.of(service.list(user.id(), filter, page, size));
    }

    @GetMapping("/{id}")
    ApiResponse<TransactionResponse> get(@AuthenticationPrincipal AuthUser user, @PathVariable long id) {
        return ApiResponse.of(service.get(user.id(), id));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    ApiResponse<TransactionChangeResponse> create(
            @AuthenticationPrincipal AuthUser user, @Valid @RequestBody TransactionRequest request) {
        return ApiResponse.of(service.create(user.id(), request));
    }

    @PutMapping("/{id}")
    ApiResponse<TransactionChangeResponse> update(@AuthenticationPrincipal AuthUser user, @PathVariable long id,
            @Valid @RequestBody TransactionRequest request) {
        return ApiResponse.of(service.update(user.id(), id, request));
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void delete(@AuthenticationPrincipal AuthUser user, @PathVariable long id) {
        service.delete(user.id(), id);
    }
}
