package com.fintrack.user;

import jakarta.validation.Constraint;
import jakarta.validation.Payload;
import jakarta.validation.ReportAsSingleViolation;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** BR02. Dùng cho mọi chỗ đặt mật khẩu mới. Chỉ nhận ASCII nên luôn dưới giới hạn 72 byte của BCrypt. */
@NotNull
@Pattern(regexp = ValidPassword.REGEX)
@ReportAsSingleViolation
@Constraint(validatedBy = {})
@Target({ElementType.FIELD, ElementType.PARAMETER, ElementType.RECORD_COMPONENT})
@Retention(RetentionPolicy.RUNTIME)
public @interface ValidPassword {

    String REGEX = "(?=.*[A-Za-z])(?=.*\\d)[\\x21-\\x7E]{8,64}";
    String MESSAGE = "Mật khẩu cần 8–64 ký tự, có cả chữ và số, không có dấu tiếng Việt hay khoảng trắng";

    String message() default MESSAGE;

    Class<?>[] groups() default {};

    Class<? extends Payload>[] payload() default {};
}
