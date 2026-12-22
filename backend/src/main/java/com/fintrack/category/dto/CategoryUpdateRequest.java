package com.fintrack.category.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CategoryUpdateRequest(
        @NotBlank(message = "Tên không được để trống") @Size(max = 50, message = "Tên tối đa 50 ký tự") String name,
        @NotBlank(message = "Chọn biểu tượng") @Size(max = 30, message = "Biểu tượng không hợp lệ") String icon,
        boolean hidden) {}
