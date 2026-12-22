package com.fintrack.admin;

import com.fintrack.admin.dto.OverviewResponse;
import com.fintrack.admin.dto.SystemReportRow;
import com.fintrack.common.dto.ApiResponse;
import com.fintrack.common.dto.GroupBy;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.List;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin")
public class AdminReportController {

    private static final MediaType CSV = new MediaType("text", "csv", StandardCharsets.UTF_8);

    private final AdminReportService adminReportService;

    public AdminReportController(AdminReportService adminReportService) {
        this.adminReportService = adminReportService;
    }

    @GetMapping("/overview")
    public ApiResponse<OverviewResponse> overview() {
        return ApiResponse.of(adminReportService.overview());
    }

    @GetMapping("/reports")
    public ApiResponse<List<SystemReportRow>> report(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam GroupBy groupBy) {
        return ApiResponse.of(adminReportService.report(from, to, groupBy));
    }

    @GetMapping("/reports/export")
    public ResponseEntity<byte[]> export(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam GroupBy groupBy) {
        byte[] body = adminReportService.reportCsv(from, to, groupBy).getBytes(StandardCharsets.UTF_8);
        String filename = "bao-cao-he-thong_%s_%s.csv".formatted(from, to);
        return ResponseEntity.ok()
                .contentType(CSV)
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.attachment().filename(filename).build().toString())
                .body(body);
    }
}
