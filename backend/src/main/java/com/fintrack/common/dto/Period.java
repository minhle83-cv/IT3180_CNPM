package com.fintrack.common.dto;

import java.time.LocalDate;
import java.time.YearMonth;
import java.time.temporal.ChronoUnit;

/** Khoảng ngày, tính cả hai đầu. */
public record Period(LocalDate from, LocalDate to) {

    public static Period ofMonth(YearMonth month) {
        return new Period(month.atDay(1), month.atEndOfMonth());
    }

    public long days() {
        return ChronoUnit.DAYS.between(from, to) + 1;
    }

    /** Khoảng liền trước có cùng số ngày. */
    public Period previous() {
        return new Period(from.minusDays(days()), from.minusDays(1));
    }
}
