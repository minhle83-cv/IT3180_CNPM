package com.fintrack.transaction;

import com.fintrack.common.dto.ApiResponse;
import com.fintrack.common.security.AuthUser;
import com.fintrack.transaction.dto.TransactionChangeResponse;
import com.fintrack.transaction.dto.TransactionRequest;
import com.fintrack.transaction.dto.TransactionResponse;
import jakarta.validation.Valid;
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

@RestController
@RequestMapping("/api/transactions")
class TransactionController {
    private final TransactionService service;

    TransactionController(TransactionService service) {
        this.service = service;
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
