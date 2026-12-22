package com.fintrack.saving.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;

/** Thân request tạo hoặc sửa mục tiêu. Hạn "sau hôm nay" được kiểm tra trong Service bằng Clock. */
public record GoalRequest(
        @NotBlank(message = "Tên mục tiêu không được để trống")
        @Size(max = 100, message = "Tên mục tiêu tối đa 100 ký tự")
        String name,

        @NotNull(message = "Số tiền mục tiêu không được để trống")
        @Positive(message = "Số tiền mục tiêu phải lớn hơn 0")
        @Max(value = 999_999_999_999L, message = "Số tiền mục tiêu tối đa 999.999.999.999 đ")
        Long targetAmount,

        @NotNull(message = "Hạn hoàn thành không được để trống")
        LocalDate deadline) {}
