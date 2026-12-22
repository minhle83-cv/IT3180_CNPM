package com.fintrack.transaction;

import com.fintrack.common.dto.GroupBy;
import com.fintrack.common.dto.Period;
import com.fintrack.common.dto.TxnType;
import com.fintrack.transaction.TransactionRepository.PeriodRow;
import com.fintrack.transaction.dto.CategorySum;
import com.fintrack.transaction.dto.PeriodSum;
import com.fintrack.transaction.dto.SystemStat;
import com.fintrack.transaction.dto.Totals;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Optional;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Số liệu tổng hợp cho module khác. Chỉ đọc, tính bằng SUM và GROUP BY trong CSDL. */
@Service
@Transactional(readOnly = true)
public class TransactionQueryService {

    private final TransactionRepository repository;

    public TransactionQueryService(TransactionRepository repository) {
        this.repository = repository;
    }

    /** categoryId = null là tổng mọi khoản Chi trong tháng. */
    public long sumExpense(long userId, YearMonth month, Long categoryId) {
        return repository.sumExpense(userId, month.atDay(1), month.atEndOfMonth(), categoryId);
    }

    public Totals totals(long userId, Period period) {
        return repository.totals(userId, period.from(), period.to());
    }

    /** Sắp xếp số tiền giảm dần. */
    public List<CategorySum> sumByCategory(long userId, TxnType type, Period period) {
        return repository.sumByCategory(userId, type, period.from(), period.to());
    }

    /** Kỳ không có giao dịch vẫn trả về với giá trị 0. */
    public List<PeriodSum> sumByPeriod(long userId, Period period, GroupBy groupBy) {
        var rows = repository.sumByPeriod(userId, period.from(), period.to(), dateFormat(groupBy));
        return fillPeriods(rows, period, groupBy).stream()
                .map(row -> new PeriodSum(row.period(), row.income(), row.expense()))
                .toList();
    }

    /** Danh mục hay dùng nhất trong các giao dịch cũ có ghi chú chứa từ khóa. */
    public Optional<Long> topCategoryByNote(long userId, TxnType type, String note) {
        if (note == null || note.isBlank()) {
            return Optional.empty();
        }
        String keyword = note.strip().replace("!", "!!").replace("%", "!%").replace("_", "!_");
        return repository.topCategoryByNote(userId, type.name(), "%" + keyword + "%");
    }

    public long countByUser(long userId) {
        return repository.countByUserId(userId);
    }

    public Optional<LocalDate> lastActivity(long userId) {
        return repository.lastActivity(userId);
    }

    /** Số giao dịch của toàn hệ thống. */
    public long countAll() {
        return repository.count();
    }

    /** Kỳ không có giao dịch vẫn trả về với giá trị 0. */
    public List<SystemStat> systemStats(Period period, GroupBy groupBy) {
        var rows = repository.systemStats(period.from(), period.to(), dateFormat(groupBy));
        return fillPeriods(rows, period, groupBy);
    }

    private static String dateFormat(GroupBy groupBy) {
        return groupBy == GroupBy.DAY ? "%Y-%m-%d" : "%Y-%m";
    }

    private static List<SystemStat> fillPeriods(List<PeriodRow> rows, Period period, GroupBy groupBy) {
        var byPeriod = new HashMap<String, PeriodRow>();
        rows.forEach(row -> byPeriod.put(row.getBucket(), row));

        var result = new ArrayList<SystemStat>();
        boolean monthly = groupBy == GroupBy.MONTH;
        // Chỉ chuẩn hóa mốc lặp. Truy vấn vẫn giới hạn đúng ngày đầu và cuối được yêu cầu.
        LocalDate cursor = monthly ? period.from().withDayOfMonth(1) : period.from();
        while (!cursor.isAfter(period.to())) {
            String key = monthly ? YearMonth.from(cursor).toString() : cursor.toString();
            PeriodRow row = byPeriod.get(key);
            result.add(row == null
                    ? new SystemStat(key, 0, 0, 0)
                    : new SystemStat(key, row.getTransactionCount(), row.getIncome(), row.getExpense()));
            cursor = monthly ? cursor.plusMonths(1) : cursor.plusDays(1);
        }
        return result;
    }
}
