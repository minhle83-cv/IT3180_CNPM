package com.fintrack.admin;

import com.fintrack.admin.dto.OverviewResponse;
import com.fintrack.admin.dto.SystemReportRow;
import com.fintrack.common.dto.GroupBy;
import com.fintrack.common.dto.Period;
import com.fintrack.common.dto.PeriodCount;
import com.fintrack.common.exception.AppException;
import com.fintrack.transaction.TransactionQueryService;
import com.fintrack.transaction.dto.SystemStat;
import com.fintrack.user.UserService;
import java.time.Clock;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

/** UC14, UC15. Chỉ gọi các hàm đếm và tổng hợp, không đọc từng giao dịch (BR09). */
@Service
public class AdminReportService {

    private static final int MAX_DAYS = 366;

    private final UserService userService;
    private final TransactionQueryService transactionQueryService;
    private final Clock clock;

    public AdminReportService(
            UserService userService, TransactionQueryService transactionQueryService, Clock clock) {
        this.userService = userService;
        this.transactionQueryService = transactionQueryService;
        this.clock = clock;
    }

    public OverviewResponse overview() {
        Period thisMonth = Period.ofMonth(YearMonth.now(clock));
        return new OverviewResponse(
                userService.countAll(),
                userService.countActive(),
                transactionQueryService.countAll(),
                userService.countCreatedByPeriod(thisMonth, GroupBy.MONTH).stream()
                        .mapToLong(PeriodCount::count).sum(),
                transactionQueryService.systemStats(thisMonth, GroupBy.MONTH).stream()
                        .mapToLong(SystemStat::transactionCount).sum());
    }

    public List<SystemReportRow> report(LocalDate from, LocalDate to, GroupBy groupBy) {
        Period period = new Period(from, to);
        if (from.isAfter(to) || period.days() > MAX_DAYS) {
            throw new AppException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR",
                    "Khoảng thời gian chưa hợp lệ: ngày bắt đầu không được sau ngày kết thúc, tối đa 366 ngày");
        }
        Map<String, SystemStat> stats = transactionQueryService.systemStats(period, groupBy).stream()
                .collect(Collectors.toMap(SystemStat::period, Function.identity()));
        return userService.countCreatedByPeriod(period, groupBy).stream()
                .map(users -> {
                    SystemStat stat = stats.getOrDefault(users.period(), new SystemStat(users.period(), 0, 0, 0));
                    return new SystemReportRow(
                            users.period(), users.count(), stat.transactionCount(), stat.income(), stat.expense());
                })
                .toList();
    }

    /** Có BOM để Excel nhận đúng tiếng Việt. Mọi ô đều là kỳ hoặc số nên không cần escape. */
    public String reportCsv(LocalDate from, LocalDate to, GroupBy groupBy) {
        return report(from, to, groupBy).stream()
                .map(row -> "%s,%d,%d,%d,%d\r\n".formatted(
                        row.period(), row.newUsers(), row.transactionCount(), row.totalIncome(), row.totalExpense()))
                .collect(Collectors.joining(
                        "", "\uFEFFKỳ,Người dùng mới,Số giao dịch,Tổng thu (VND),Tổng chi (VND)\r\n", ""));
    }
}
