package com.fintrack.report;

import com.fintrack.common.dto.Period;
import com.fintrack.common.dto.TxnType;
import com.fintrack.report.dto.CategoryReport;
import com.fintrack.report.dto.ReportSummary;
import java.util.List;
import org.springframework.stereotype.Service;

@Service
public class ReportService {

    public ReportSummary summary(long userId, Period period) {
        throw new UnsupportedOperationException("Chưa viết: Quân phụ trách");
    }

    /** Sắp xếp số tiền giảm dần. */
    public List<CategoryReport> byCategory(long userId, TxnType type, Period period) {
        throw new UnsupportedOperationException("Chưa viết: Quân phụ trách");
    }
}
