package com.fintrack.insight;

import com.fintrack.category.Category;
import com.fintrack.category.CategoryService;
import com.fintrack.category.dto.CategoryRef;
import com.fintrack.common.dto.Period;
import com.fintrack.common.dto.TxnType;
import com.fintrack.insight.dto.CategorySuggestion;
import com.fintrack.insight.dto.Forecast;
import com.fintrack.insight.dto.InsightComment;
import com.fintrack.report.ReportService;
import com.fintrack.report.dto.CategoryReport;
import com.fintrack.report.dto.ReportSummary;
import com.fintrack.transaction.TransactionQueryService;
import java.text.NumberFormat;
import java.time.Clock;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Dự báo, nhận xét và gợi ý danh mục theo quy tắc (ARCHITECTURE.md mục 8.4), không gọi dịch vụ AI. */
@Service
@Transactional(readOnly = true)
public class InsightService {

    private static final Locale VIETNAMESE = Locale.forLanguageTag("vi-VN");

    private final ReportService reportService;
    private final TransactionQueryService transactionQueryService;
    private final CategoryService categoryService;
    private final Clock clock;

    public InsightService(
            ReportService reportService,
            TransactionQueryService transactionQueryService,
            CategoryService categoryService,
            Clock clock) {
        this.reportService = reportService;
        this.transactionQueryService = transactionQueryService;
        this.categoryService = categoryService;
        this.clock = clock;
    }

    /** Chỉ áp dụng cho tháng hiện tại. */
    public Forecast forecast(long userId) {
        LocalDate today = LocalDate.now(clock);
        long spent = transactionQueryService.sumExpense(userId, YearMonth.from(today), null);
        int daysPassed = today.getDayOfMonth();
        int daysInMonth = today.lengthOfMonth();
        return new Forecast(
                spent, InsightRules.forecast(spent, daysPassed, daysInMonth), daysPassed, daysInMonth);
    }

    /** Mỗi quy tắc khớp cho một nhận xét. Không khớp quy tắc nào → danh sách rỗng. */
    public List<InsightComment> comments(long userId, Period period) {
        ReportSummary summary = reportService.summary(userId, period);
        List<InsightComment> comments = new ArrayList<>();
        if (InsightRules.isExpenseOverIncome(summary.income(), summary.expense())) {
            comments.add(new InsightComment(
                    "EXPENSE_OVER_INCOME",
                    "Bạn đã chi nhiều hơn thu " + number(summary.expense() - summary.income()) + " đ"));
        }
        if (InsightRules.isExpenseIncreased(summary.expense(), summary.previous().expense())) {
            comments.add(new InsightComment(
                    "EXPENSE_INCREASED",
                    "Chi tiêu tăng " + number(summary.expenseChangePercent()) + "% so với kỳ trước"));
        }
        // Danh sách giảm dần nên chỉ cần xét danh mục đứng đầu
        reportService.byCategory(userId, TxnType.EXPENSE, period).stream()
                .findFirst()
                .filter(top -> InsightRules.isDominant(top.amount(), summary.expense()))
                .map(InsightService::dominantComment)
                .ifPresent(comments::add);
        return comments;
    }

    /** Ưu tiên lịch sử của chính người dùng, sau đó tới bảng từ khóa. Không gợi ý danh mục đã ẩn. */
    public CategorySuggestion suggestCategory(long userId, TxnType type, String note) {
        if (note.isBlank()) {
            return new CategorySuggestion(null);
        }
        return new CategorySuggestion(fromHistory(userId, type, note)
                .or(() -> fromKeywords(type, note))
                .map(CategoryRef::from)
                .orElse(null));
    }

    private Optional<Category> fromHistory(long userId, TxnType type, String note) {
        return transactionQueryService.topCategoryByNote(userId, type, note)
                .map(id -> categoryService.getByIds(List.of(id)).get(id))
                .filter(category -> !category.isHidden());
    }

    private Optional<Category> fromKeywords(TxnType type, String note) {
        return CategoryKeywords.match(type, note).flatMap(name -> categoryService.listSystem().stream()
                .filter(category -> !category.isHidden()
                        && category.getType() == type
                        && category.getName().equals(name))
                .findFirst());
    }

    private static InsightComment dominantComment(CategoryReport top) {
        return new InsightComment(
                "CATEGORY_DOMINANT",
                "Danh mục \"" + top.category().name() + "\" chiếm " + number(top.percent()) + "% tổng chi");
    }

    /** 1.500.000 hoặc 33,3 theo cách viết của Việt Nam. */
    private static String number(Number value) {
        return NumberFormat.getNumberInstance(VIETNAMESE).format(value);
    }
}
