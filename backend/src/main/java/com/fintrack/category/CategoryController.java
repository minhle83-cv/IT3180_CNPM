package com.fintrack.category;

import com.fintrack.category.dto.CategoryRequest;
import com.fintrack.category.dto.CategoryResponse;
import com.fintrack.category.dto.CategoryUpdateRequest;
import com.fintrack.common.dto.ApiResponse;
import com.fintrack.common.dto.TxnType;
import com.fintrack.common.security.AuthUser;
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
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/categories")
public class CategoryController {

    private final CategoryService service;

    public CategoryController(CategoryService service) {
        this.service = service;
    }

    @GetMapping
    ApiResponse<List<CategoryResponse>> list(
            @AuthenticationPrincipal AuthUser user,
            @RequestParam(required = false) TxnType type,
            @RequestParam(defaultValue = "false") boolean includeHidden) {
        return ApiResponse.of(service.list(user.id(), type, includeHidden).stream()
                .map(CategoryResponse::from).toList());
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    ApiResponse<CategoryResponse> create(
            @AuthenticationPrincipal AuthUser user, @Valid @RequestBody CategoryRequest request) {
        return ApiResponse.of(CategoryResponse.from(service.create(user.id(), request)));
    }

    @PutMapping("/{id}")
    ApiResponse<CategoryResponse> update(
            @AuthenticationPrincipal AuthUser user, @PathVariable long id,
            @Valid @RequestBody CategoryUpdateRequest request) {
        return ApiResponse.of(CategoryResponse.from(service.update(user.id(), id, request)));
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void hide(@AuthenticationPrincipal AuthUser user, @PathVariable long id) {
        service.hide(user.id(), id);
    }
}
