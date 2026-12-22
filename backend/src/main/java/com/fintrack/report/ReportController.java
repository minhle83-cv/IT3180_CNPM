package com.fintrack.report;

import com.fintrack.common.dto.ApiResponse;
import com.fintrack.common.dto.GroupBy;
import com.fintrack.common.dto.Period;
import com.fintrack.common.dto.TxnType;
import com.fintrack.common.security.AuthUser;
import com.fintrack.report.dto.CategoryReport;
import com.fintrack.report.dto.ReportSummary;
import com.fintrack.transaction.dto.PeriodSum;
import java.time.LocalDate;
import java.util.List;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.format.annotation.DateTimeFormat.ISO;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** API báo cáo cá nhân, docs/api.md mục 10. */
@RestController
@RequestMapping("/api/reports")
public class ReportController {

    private final ReportService reportService;

    public ReportController(ReportService reportService) {
        this.reportService = reportService;
    }

    @GetMapping("/summary")
    public ApiResponse<ReportSummary> summary(
            @AuthenticationPrincipal AuthUser user,
            @RequestParam @DateTimeFormat(iso = ISO.DATE) LocalDate from,
            @RequestParam @DateTimeFormat(iso = ISO.DATE) LocalDate to) {
        return ApiResponse.of(reportService.summary(user.id(), new Period(from, to)));
    }

    @GetMapping("/by-category")
    public ApiResponse<List<CategoryReport>> byCategory(
            @AuthenticationPrincipal AuthUser user,
            @RequestParam(defaultValue = "EXPENSE") TxnType type,
            @RequestParam @DateTimeFormat(iso = ISO.DATE) LocalDate from,
            @RequestParam @DateTimeFormat(iso = ISO.DATE) LocalDate to) {
        return ApiResponse.of(reportService.byCategory(user.id(), type, new Period(from, to)));
    }

    @GetMapping("/trend")
    public ApiResponse<List<PeriodSum>> trend(
            @AuthenticationPrincipal AuthUser user,
            @RequestParam @DateTimeFormat(iso = ISO.DATE) LocalDate from,
            @RequestParam @DateTimeFormat(iso = ISO.DATE) LocalDate to,
            @RequestParam GroupBy groupBy) {
        return ApiResponse.of(reportService.trend(user.id(), new Period(from, to), groupBy));
    }
}
