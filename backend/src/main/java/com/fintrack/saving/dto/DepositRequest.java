package com.fintrack.saving.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PastOrPresent;
import jakarta.validation.constraints.Positive;
import java.time.LocalDate;

/** Thân request nạp tiền vào mục tiêu (BR03, BR04). */
public record DepositRequest(
        @NotNull(message = "Số tiền nạp không được để trống")
        @Positive(message = "Số tiền nạp phải lớn hơn 0")
        @Max(value = 999_999_999_999L, message = "Số tiền nạp tối đa 999.999.999.999 đ")
        Long amount,

        @NotNull(message = "Ngày nạp không được để trống")
        @PastOrPresent(message = "Ngày nạp không được ở tương lai")
        LocalDate depositDate) {}
