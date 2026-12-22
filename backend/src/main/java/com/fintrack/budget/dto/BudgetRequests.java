package com.fintrack.budget.dto;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import java.math.BigDecimal;

public final class BudgetRequests {

    public static final int MAX_YEAR = 9999;
    private static final long MAX_AMOUNT = 999_999_999_999L;

    private BudgetRequests() {}

    public record Create(
            @NotNull(message = "Chọn tháng")
            @Min(value = 1, message = "Tháng phải từ 1 đến 12")
            @Max(value = 12, message = "Tháng phải từ 1 đến 12")
            @Digits(integer = 2, fraction = 0, message = "Tháng phải là số nguyên") BigDecimal month,
            @NotNull(message = "Nhập năm")
            @Min(value = 1, message = "Năm phải từ 1 đến 9999")
            @Max(value = MAX_YEAR, message = "Năm phải từ 1 đến 9999")
            @Digits(integer = 4, fraction = 0, message = "Năm phải là số nguyên") BigDecimal year,
            @Positive(message = "Mã danh mục phải lớn hơn 0")
            @DecimalMax(value = "9223372036854775807", message = "Mã danh mục quá lớn")
            @Digits(integer = 19, fraction = 0, message = "Mã danh mục phải là số nguyên") BigDecimal categoryId,
            @NotNull(message = "Nhập hạn mức")
            @Positive(message = "Hạn mức phải lớn hơn 0")
            @Max(value = MAX_AMOUNT, message = "Hạn mức tối đa là 999.999.999.999 đồng")
            @Digits(integer = 12, fraction = 0, message = "Hạn mức phải là số nguyên đồng") BigDecimal limitAmount) {}

    public record Update(
            @NotNull(message = "Nhập hạn mức")
            @Positive(message = "Hạn mức phải lớn hơn 0")
            @Max(value = MAX_AMOUNT, message = "Hạn mức tối đa là 999.999.999.999 đồng")
            @Digits(integer = 12, fraction = 0, message = "Hạn mức phải là số nguyên đồng") BigDecimal limitAmount) {}

    public record Copy(
            @NotNull(message = "Chọn tháng")
            @Min(value = 1, message = "Tháng phải từ 1 đến 12")
            @Max(value = 12, message = "Tháng phải từ 1 đến 12")
            @Digits(integer = 2, fraction = 0, message = "Tháng phải là số nguyên") BigDecimal month,
            @NotNull(message = "Nhập năm")
            @Min(value = 1, message = "Năm phải từ 1 đến 9999")
            @Max(value = MAX_YEAR, message = "Năm phải từ 1 đến 9999")
            @Digits(integer = 4, fraction = 0, message = "Năm phải là số nguyên") BigDecimal year) {}
}
