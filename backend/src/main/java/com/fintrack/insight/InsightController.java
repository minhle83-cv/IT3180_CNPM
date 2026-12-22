package com.fintrack.insight;

import com.fintrack.common.dto.ApiResponse;
import com.fintrack.common.dto.Period;
import com.fintrack.common.dto.TxnType;
import com.fintrack.common.security.AuthUser;
import com.fintrack.insight.dto.CategorySuggestion;
import com.fintrack.insight.dto.Forecast;
import com.fintrack.insight.dto.InsightComment;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import java.util.List;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.format.annotation.DateTimeFormat.ISO;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** API phần thông minh, docs/api.md mục 11. */
@RestController
@RequestMapping("/api/insights")
public class InsightController {

    private final InsightService insightService;

    public InsightController(InsightService insightService) {
        this.insightService = insightService;
    }

    @GetMapping("/forecast")
    public ApiResponse<Forecast> forecast(@AuthenticationPrincipal AuthUser user) {
        return ApiResponse.of(insightService.forecast(user.id()));
    }

    @GetMapping("/comments")
    public ApiResponse<List<InsightComment>> comments(
            @AuthenticationPrincipal AuthUser user,
            @RequestParam @DateTimeFormat(iso = ISO.DATE) LocalDate from,
            @RequestParam @DateTimeFormat(iso = ISO.DATE) LocalDate to) {
        return ApiResponse.of(insightService.comments(user.id(), new Period(from, to)));
    }

    @GetMapping("/category-suggestion")
    public ApiResponse<CategorySuggestion> suggestCategory(
            @AuthenticationPrincipal AuthUser user,
            @RequestParam TxnType type,
            @RequestParam @Size(max = 255, message = "Ghi chú tối đa 255 ký tự") String note) {
        return ApiResponse.of(insightService.suggestCategory(user.id(), type, note));
    }
}
