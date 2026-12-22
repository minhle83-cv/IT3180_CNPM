package com.fintrack.transaction;

import com.fintrack.common.dto.TxnType;
import com.fintrack.common.exception.AppException;
import java.time.LocalDate;
import java.time.YearMonth;
import org.springframework.http.HttpStatus;

record TransactionFilter(
        Integer month, Integer year, LocalDate from, LocalDate to, TxnType type, Long categoryId, String query) {

    DateRange resolveDates(int currentYear) {
        if (month != null) {
            if (from != null || to != null) {
                throw invalid("Không thể dùng bộ lọc tháng cùng khoảng ngày");
            }
            var selected = YearMonth.of(year != null ? year : currentYear, month);
            return new DateRange(selected.atDay(1), selected.atEndOfMonth());
        }
        if (from != null && to != null && from.isAfter(to)) {
            throw invalid("Ngày bắt đầu không được sau ngày kết thúc");
        }
        if (from == null && to == null && year != null) {
            return new DateRange(LocalDate.of(year, 1, 1), LocalDate.of(year, 12, 31));
        }
        return new DateRange(from, to);
    }

    static String notePattern(String query) {
        if (query == null || query.isBlank()) {
            return null;
        }
        String escaped = query.strip().replace("!", "!!").replace("%", "!%").replace("_", "!_");
        return "%" + escaped + "%";
    }

    private static AppException invalid(String message) {
        return new AppException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", message);
    }

    record DateRange(LocalDate from, LocalDate to) {}
}
