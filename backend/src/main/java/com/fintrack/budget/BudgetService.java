package com.fintrack.budget;

import com.fintrack.budget.dto.BudgetResponse;
import com.fintrack.category.Category;
import com.fintrack.category.CategoryService;
import com.fintrack.category.dto.CategoryRef;
import com.fintrack.common.dto.TxnType;
import com.fintrack.common.event.BudgetAlert;
import com.fintrack.common.event.BudgetKey;
import com.fintrack.common.exception.AppException;
import com.fintrack.transaction.TransactionQueryService;
import com.fintrack.user.UserService;
import java.sql.SQLException;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

@Service
public class BudgetService {

    // BudgetKey dùng long. Giá trị 0 chỉ đại diện cho ngân sách tổng.
    private static final long TOTAL_CATEGORY_KEY = 0;
    private static final int MYSQL_DUPLICATE_KEY = 1062;

    private final BudgetRepository repository;
    private final CategoryService categories;
    private final TransactionQueryService transactions;
    private final UserService users;
    private final BudgetAlertService alerts;

    public BudgetService(BudgetRepository repository, CategoryService categories,
            TransactionQueryService transactions, UserService users, BudgetAlertService alerts) {
        this.repository = repository;
        this.categories = categories;
        this.transactions = transactions;
        this.users = users;
        this.alerts = alerts;
    }

    @Transactional(readOnly = true)
    public List<BudgetResponse> list(long userId, YearMonth period) {
        List<Budget> budgets = repository.findForMonth(userId, period.getYear(), period.getMonthValue());
        if (budgets.isEmpty()) {
            return List.of();
        }
        return responses(userId, period, budgets, loadCategories(budgets));
    }

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public BudgetResponse.Change create(long userId, YearMonth period, Long categoryId, long limitAmount) {
        Category category = categoryId == null ? null : categories.getUsable(userId, categoryId);
        if (category != null && category.getType() != TxnType.EXPENSE) {
            throw AppException.conflict("CATEGORY_TYPE_MISMATCH", "Chỉ có thể đặt ngân sách cho danh mục chi");
        }
        // Khóa ngân sách hiện có trước INSERT để cùng thứ tự với kiểm tra cảnh báo.
        List<Budget> locked = repository.lockForAlert(userId, period.getYear(), period.getMonthValue(),
                Set.of(categoryKey(categoryId)));
        if (repository.existsByUserIdAndYearAndMonthAndCategoryId(
                userId, period.getYear(), period.getMonthValue(), categoryId)) {
            throw budgetExists();
        }
        Budget budget = new Budget();
        budget.setUserId(userId);
        budget.setYear(period.getYear());
        budget.setMonth(period.getMonthValue());
        budget.setCategoryId(categoryId);
        budget.setLimitAmount(limitAmount);
        try {
            repository.saveAndFlush(budget);
        } catch (DataIntegrityViolationException ex) {
            if (ex.getMostSpecificCause() instanceof SQLException sql && sql.getErrorCode() == MYSQL_DUPLICATE_KEY) {
                throw budgetExists();
            }
            throw ex;
        }
        // INSERT đã khóa dòng mới. Quét FOR UPDATE lần nữa có thể chờ dòng đang chèn trùng.
        List<Budget> affected = new ArrayList<>(locked);
        affected.add(budget);
        return change(userId, period, budget, category, alerts.checkLocked(userId, period, affected));
    }

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public BudgetResponse.Change update(long userId, long id, long limitAmount) {
        // Chỉ đọc thông tin xác định phạm vi. Nạp entity sau khi đã khóa để lấy mức mới nhất.
        var scope = repository.findScopeByIdAndUserId(id, userId).orElseThrow(AppException::notFound);
        Budget budget = repository.lockForAlert(userId, scope.getYear(), scope.getMonth(), Set.of(categoryKey(scope.getCategoryId())))
                .stream().filter(candidate -> candidate.getId() == id).findFirst().orElseThrow(AppException::notFound);
        budget.setLimitAmount(limitAmount);
        Category category = categoryFor(budget, loadCategories(List.of(budget)));
        YearMonth period = YearMonth.of(budget.getYear(), budget.getMonth());
        return change(userId, period, budget, category, alerts.check(userId, Set.of(key(period, budget.getCategoryId()))));
    }

    @Transactional
    public void delete(long userId, long id) {
        repository.delete(ownedBudget(userId, id));
    }

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public BudgetResponse.Copy copy(long userId, YearMonth target) {
        YearMonth previous = target.minusMonths(1);
        List<Budget> sources = repository.findForMonth(userId, previous.getYear(), previous.getMonthValue());
        Map<Long, Category> sourceCategories = loadCategories(sources);
        List<Budget> candidates = sources.stream()
                .filter(source -> source.getCategoryId() == null || isCopyable(sourceCategories.get(source.getCategoryId())))
                .toList();
        if (candidates.isEmpty()) {
            return new BudgetResponse.Copy(List.of(), List.of());
        }
        Set<Long> candidateKeys = candidates.stream().map(source -> categoryKey(source.getCategoryId()))
                .collect(Collectors.toSet());
        repository.lockForAlert(userId, target.getYear(), target.getMonthValue(), candidateKeys);
        Set<Long> copiedCategories = new HashSet<>();
        for (Budget source : candidates) {
            if (repository.copyIfMissing(userId, source.getId(), target.getYear(), target.getMonthValue()) == 1) {
                copiedCategories.add(source.getCategoryId());
            }
        }
        if (copiedCategories.isEmpty()) {
            return new BudgetResponse.Copy(List.of(), List.of());
        }
        Set<BudgetKey> affected = copiedCategories.stream().map(categoryId -> key(target, categoryId))
                .collect(Collectors.toSet());
        List<BudgetAlert> newAlerts = alerts.check(userId, affected);
        List<Budget> copied = repository.findForMonth(userId, target.getYear(), target.getMonthValue()).stream()
                .filter(budget -> copiedCategories.contains(budget.getCategoryId()))
                .toList();
        return new BudgetResponse.Copy(responses(userId, target, copied, sourceCategories), newAlerts);
    }

    private BudgetResponse.Change change(long userId, YearMonth period, Budget budget, Category category,
            List<BudgetAlert> newAlerts) {
        return new BudgetResponse.Change(
                response(userId, period, budget, category, users.getAlertThreshold(userId)), newAlerts);
    }

    private List<BudgetResponse> responses(
            long userId, YearMonth period, List<Budget> budgets, Map<Long, Category> byId) {
        int threshold = users.getAlertThreshold(userId);
        return budgets.stream()
                .map(budget -> response(userId, period, budget, categoryFor(budget, byId), threshold))
                .toList();
    }

    private BudgetResponse response(long userId, YearMonth period, Budget budget, Category category, int threshold) {
        long spent = transactions.sumExpense(userId, period, budget.getCategoryId());
        CategoryRef categoryRef = budget.getCategoryId() == null ? null : CategoryRef.from(category);
        return BudgetResponse.from(budget, categoryRef, BudgetProgress.calculate(spent, budget.getLimitAmount(), threshold));
    }

    private Map<Long, Category> loadCategories(List<Budget> budgets) {
        Set<Long> ids = budgets.stream().map(Budget::getCategoryId).filter(Objects::nonNull).collect(Collectors.toSet());
        return ids.isEmpty() ? Map.of() : categories.getByIds(ids);
    }

    private static Category categoryFor(Budget budget, Map<Long, Category> byId) {
        return budget.getCategoryId() == null ? null : byId.get(budget.getCategoryId());
    }

    private Budget ownedBudget(long userId, long id) {
        return repository.findByIdAndUserId(id, userId).orElseThrow(AppException::notFound);
    }

    private static boolean isCopyable(Category category) {
        return category != null && !category.isHidden() && category.getType() == TxnType.EXPENSE;
    }

    private static BudgetKey key(YearMonth period, Long categoryId) {
        return new BudgetKey(period.getYear(), period.getMonthValue(), categoryKey(categoryId));
    }

    private static long categoryKey(Long categoryId) {
        return categoryId == null ? TOTAL_CATEGORY_KEY : categoryId;
    }

    private static AppException budgetExists() {
        return AppException.conflict("BUDGET_EXISTS", "Ngân sách đã tồn tại trong tháng này");
    }
}
