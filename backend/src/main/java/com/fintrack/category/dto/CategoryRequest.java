package com.fintrack.category.dto;

import com.fintrack.common.dto.TxnType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** Tạo danh mục. Loại không đổi được sau khi tạo. */
public record CategoryRequest(
        @NotBlank(message = "Tên không được để trống") @Size(max = 50, message = "Tên tối đa 50 ký tự") String name,
        @NotNull(message = "Chọn loại Thu hoặc Chi") TxnType type,
        @NotBlank(message = "Chọn biểu tượng") @Size(max = 30, message = "Biểu tượng không hợp lệ") String icon) {}
