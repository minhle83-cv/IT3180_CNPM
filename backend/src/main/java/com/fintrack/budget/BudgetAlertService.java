package com.fintrack.budget;

import com.fintrack.category.Category;
import com.fintrack.category.CategoryService;
import com.fintrack.common.event.BudgetAlert;
import com.fintrack.common.event.BudgetKey;
import com.fintrack.notification.NotificationService;
import com.fintrack.notification.NotificationType;
import com.fintrack.transaction.TransactionQueryService;
import com.fintrack.user.UserService;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.TreeMap;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/** UC08. Thuật toán và các ràng buộc bắt buộc ở ARCHITECTURE.md mục 8.2. */
@Service
public class BudgetAlertService {

    private final BudgetRepository budgets;
    private final TransactionQueryService transactions;
    private final UserService users;
    private final CategoryService categories;
    private final NotificationService notifications;

    public BudgetAlertService(BudgetRepository budgets, TransactionQueryService transactions,
            UserService users, CategoryService categories, NotificationService notifications) {
        this.budgets = budgets;
        this.transactions = transactions;
        this.users = users;
        this.categories = categories;
        this.notifications = notifications;
    }

    /** So mức chi mới với last_alert_level, trả về các cảnh báo vừa phát sinh. */
    @Transactional(isolation = Isolation.READ_COMMITTED)
    public List<BudgetAlert> check(long userId, Set<BudgetKey> affected) {
        if (affected.isEmpty()) {
            return List.of();
        }
        Map<YearMonth, Set<Long>> byPeriod = new TreeMap<>();
        for (BudgetKey key : affected) {
            YearMonth period = YearMonth.of(key.year(), key.month());
            byPeriod.computeIfAbsent(period, ignored -> new HashSet<>()).add(key.categoryId());
        }
        int threshold = users.getAlertThreshold(userId);
        List<LevelIncrease> increases = new ArrayList<>();
        for (var entry : byPeriod.entrySet()) {
            YearMonth period = entry.getKey();
            List<Budget> locked = budgets.lockForAlert(userId, period.getYear(), period.getMonthValue(), entry.getValue());
            evaluate(userId, period, threshold, locked, increases);
        }
        return notifyIncreases(userId, increases);
    }

    /** Các dòng đã được khóa hoặc chèn trong cùng transaction tạo ngân sách. */
    @Transactional(propagation = Propagation.MANDATORY)
    List<BudgetAlert> checkLocked(long userId, YearMonth period, List<Budget> locked) {
        List<LevelIncrease> increases = new ArrayList<>();
        evaluate(userId, period, users.getAlertThreshold(userId), locked, increases);
        return notifyIncreases(userId, increases);
    }

    private void evaluate(long userId, YearMonth period, int threshold, List<Budget> locked, List<LevelIncrease> increases) {
        for (Budget budget : locked) {
            long spent = transactions.sumExpense(userId, period, budget.getCategoryId());
            AlertLevel level = BudgetProgress.calculate(spent, budget.getLimitAmount(), threshold).level();
            int change = level.compareTo(budget.getLastAlertLevel());
            if (change != 0) {
                budget.setLastAlertLevel(level);
            }
            if (change > 0) {
                increases.add(new LevelIncrease(budget, spent));
            }
        }
    }

    private List<BudgetAlert> notifyIncreases(long userId, List<LevelIncrease> increases) {
        Set<Long> categoryIds = increases.stream().map(increase -> increase.budget().getCategoryId())
                .filter(Objects::nonNull).collect(Collectors.toSet());
        Map<Long, Category> byId = categoryIds.isEmpty() ? Map.of() : categories.getByIds(categoryIds);
        return increases.stream().map(increase -> notify(userId, increase, byId)).toList();
    }

    private BudgetAlert notify(long userId, LevelIncrease increase, Map<Long, Category> byId) {
        Budget budget = increase.budget();
        Long categoryId = budget.getCategoryId();
        String categoryName = categoryId == null ? null : byId.get(categoryId).getName();
        boolean over = budget.getLastAlertLevel() == AlertLevel.OVER;
        String scope = categoryName == null ? "tổng" : "danh mục " + categoryName;
        String status = over ? " đã đạt hoặc vượt hạn mức." : " đã gần vượt hạn mức.";
        String message = "Ngân sách " + scope + " tháng " + budget.getMonth() + "/" + budget.getYear() + status;
        notifications.create(userId, over ? NotificationType.BUDGET_OVER : NotificationType.BUDGET_NEAR, message);
        return new BudgetAlert(budget.getId(), budget.getLastAlertLevel().name(), categoryName, increase.spent(),
                budget.getLimitAmount(), message);
    }

    private record LevelIncrease(Budget budget, long spent) {}
}
