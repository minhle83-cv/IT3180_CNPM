package com.fintrack.report;

import com.fintrack.category.Category;
import com.fintrack.category.CategoryService;
import com.fintrack.category.dto.CategoryRef;
import com.fintrack.common.dto.GroupBy;
import com.fintrack.common.dto.Period;
import com.fintrack.common.dto.TxnType;
import com.fintrack.common.exception.AppException;
import com.fintrack.report.dto.CategoryReport;
import com.fintrack.report.dto.ReportSummary;
import com.fintrack.transaction.TransactionQueryService;
import com.fintrack.transaction.dto.CategorySum;
import com.fintrack.transaction.dto.PeriodSum;
import com.fintrack.transaction.dto.Totals;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Báo cáo cá nhân (UC11, ARCHITECTURE.md mục 8.4). Số liệu do module transaction tổng hợp theo userId. */
@Service
@Transactional(readOnly = true)
public class ReportService {

    private static final int MAX_DAYS = 366;

    private final TransactionQueryService transactionQueryService;
    private final CategoryService categoryService;

    public ReportService(TransactionQueryService transactionQueryService, CategoryService categoryService) {
        this.transactionQueryService = transactionQueryService;
        this.categoryService = categoryService;
    }

    /** So với khoảng liền trước có cùng số ngày. */
    public ReportSummary summary(long userId, Period period) {
        requireValid(period);
        Totals current = transactionQueryService.totals(userId, period);
        Totals previous = transactionQueryService.totals(userId, period.previous());
        return new ReportSummary(
                current.income(),
                current.expense(),
                current.balance(),
                new ReportSummary.Previous(previous.income(), previous.expense(), previous.balance()),
                ReportCalculator.changePercent(current.income(), previous.income()),
                ReportCalculator.changePercent(current.expense(), previous.expense()));
    }

    /** Sắp xếp số tiền giảm dần. */
    public List<CategoryReport> byCategory(long userId, TxnType type, Period period) {
        requireValid(period);
        List<CategorySum> sums = transactionQueryService.sumByCategory(userId, type, period);
        if (sums.isEmpty()) {
            return List.of();
        }
        long total = sums.stream().mapToLong(CategorySum::amount).sum();
        Map<Long, Category> categories =
                categoryService.getByIds(sums.stream().map(CategorySum::categoryId).toList());
        return sums.stream()
                .map(sum -> new CategoryReport(
                        CategoryRef.from(categories.get(sum.categoryId())),
                        sum.amount(),
                        ReportCalculator.sharePercent(sum.amount(), total)))
                .toList();
    }

    /** Kỳ không có giao dịch vẫn có mặt với giá trị 0. */
    public List<PeriodSum> trend(long userId, Period period, GroupBy groupBy) {
        requireValid(period);
        return transactionQueryService.sumByPeriod(userId, period, groupBy);
    }

    private static void requireValid(Period period) {
        if (period.from().isAfter(period.to())) {
            throw new AppException(
                    HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", "Ngày bắt đầu không được sau ngày kết thúc");
        }
        if (period.days() > MAX_DAYS) {
            throw new AppException(
                    HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", "Khoảng thời gian tối đa " + MAX_DAYS + " ngày");
        }
    }
}
