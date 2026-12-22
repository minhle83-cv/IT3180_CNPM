package com.fintrack.transaction.dto;

import com.fintrack.common.dto.TxnType;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PastOrPresent;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;

public record TransactionRequest(
        @NotNull(message = "Chọn loại Thu hoặc Chi") TxnType type,
        @NotNull(message = "Nhập số tiền")
        @Positive(message = "Số tiền phải lớn hơn 0")
        @Max(value = 999_999_999_999L, message = "Số tiền tối đa là 999.999.999.999 đồng") Long amount,
        @NotNull(message = "Chọn danh mục")
        @Positive(message = "Danh mục không hợp lệ") Long categoryId,
        @NotNull(message = "Chọn ngày giao dịch")
        @PastOrPresent(message = "Ngày giao dịch không được ở tương lai") LocalDate txnDate,
        @Size(max = 255, message = "Ghi chú tối đa 255 ký tự") String note) {}
