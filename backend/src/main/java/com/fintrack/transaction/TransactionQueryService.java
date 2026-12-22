package com.fintrack.transaction;

import com.fintrack.common.dto.GroupBy;
import com.fintrack.common.dto.Period;
import com.fintrack.common.dto.TxnType;
import com.fintrack.transaction.dto.CategorySum;
import com.fintrack.transaction.dto.PeriodSum;
import com.fintrack.transaction.dto.SystemStat;
import com.fintrack.transaction.dto.Totals;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.List;
import java.util.Optional;
import org.springframework.stereotype.Service;

/** Số liệu tổng hợp cho module khác. Chỉ đọc, tính bằng SUM và GROUP BY trong CSDL. */
@Service
public class TransactionQueryService {

    /** categoryId = null là tổng mọi khoản Chi trong tháng. */
    public long sumExpense(long userId, YearMonth month, Long categoryId) {
        throw new UnsupportedOperationException("Chưa viết: Minh phụ trách");
    }

    public Totals totals(long userId, Period period) {
        throw new UnsupportedOperationException("Chưa viết: Minh phụ trách");
    }

    /** Sắp xếp số tiền giảm dần. */
    public List<CategorySum> sumByCategory(long userId, TxnType type, Period period) {
        throw new UnsupportedOperationException("Chưa viết: Minh phụ trách");
    }

    /** Kỳ không có giao dịch vẫn trả về với giá trị 0. */
    public List<PeriodSum> sumByPeriod(long userId, Period period, GroupBy groupBy) {
        throw new UnsupportedOperationException("Chưa viết: Minh phụ trách");
    }

    /** Danh mục hay dùng nhất trong các giao dịch cũ có ghi chú chứa từ khóa. */
    public Optional<Long> topCategoryByNote(long userId, TxnType type, String note) {
        throw new UnsupportedOperationException("Chưa viết: Minh phụ trách");
    }

    public long countByUser(long userId) {
        throw new UnsupportedOperationException("Chưa viết: Minh phụ trách");
    }

    public Optional<LocalDate> lastActivity(long userId) {
        throw new UnsupportedOperationException("Chưa viết: Minh phụ trách");
    }

    /** Số giao dịch của toàn hệ thống. */
    public long countAll() {
        throw new UnsupportedOperationException("Chưa viết: Minh phụ trách");
    }

    /** Kỳ không có giao dịch vẫn trả về với giá trị 0. */
    public List<SystemStat> systemStats(Period period, GroupBy groupBy) {
        throw new UnsupportedOperationException("Chưa viết: Minh phụ trách");
    }
}
