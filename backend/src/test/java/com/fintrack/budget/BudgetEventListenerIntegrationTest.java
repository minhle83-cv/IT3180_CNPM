package com.fintrack.budget;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.nullable;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import com.fintrack.category.Category;
import com.fintrack.category.CategoryService;
import com.fintrack.common.dto.TxnType;
import com.fintrack.common.event.BudgetAlert;
import com.fintrack.common.event.BudgetKey;
import com.fintrack.common.event.TransactionChangedEvent;
import com.fintrack.support.IntegrationTest;
import com.fintrack.transaction.TransactionQueryService;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import java.time.YearMonth;
import java.util.Collection;
import java.util.List;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.transaction.IllegalTransactionStateException;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

class BudgetEventListenerIntegrationTest extends IntegrationTest {

    private static final YearMonth JANUARY = YearMonth.of(2026, 1);
    private static final YearMonth FEBRUARY = JANUARY.plusMonths(1);

    @Autowired private ApplicationEventPublisher events;
    @PersistenceContext private EntityManager entityManager;
    @MockitoBean private TransactionQueryService transactions;
    @MockitoBean private CategoryService categories;

    private long food;
    private long shopping;

    @BeforeEach
    void stubPublicQueriesAgainstFixtureData() {
        food = systemCategoryId("Ăn uống", "EXPENSE");
        shopping = systemCategoryId("Mua sắm", "EXPENSE");
        when(transactions.sumExpense(anyLong(), any(YearMonth.class), nullable(Long.class))).thenAnswer(invocation ->
                sumExpenses(invocation.getArgument(0), invocation.getArgument(1), invocation.getArgument(2)));
        when(categories.getByIds(anyCollection())).thenAnswer(invocation -> {
            Collection<Long> ids = invocation.getArgument(0);
            return ids.stream().collect(Collectors.toMap(Function.identity(), this::categoryFixture));
        });
    }

    @Test
    void expenseCreationAppendsCategoryAndTotalAlertsBeforePublishReturns() {
        long userId = createUser("budget-event-owner@example.com").getId();
        long other = createUser("budget-event-other@example.com").getId();
        long total = insertBudget(userId, JANUARY, null, AlertLevel.NORMAL);
        long byCategory = insertBudget(userId, JANUARY, food, AlertLevel.NORMAL);
        long unrelated = insertBudget(userId, JANUARY, shopping, AlertLevel.NORMAL);
        insertTransaction(other, JANUARY, food, TxnType.EXPENSE, 700);
        insertTransaction(userId, JANUARY, food, TxnType.EXPENSE, 800);

        var result = publish(userId, Set.of(key(JANUARY, food)));

        assertEquals(List.of(total, byCategory), alertIds(result));
        assertTrue(result.stream().allMatch(alert -> "NEAR".equals(alert.level()) && alert.spent() == 800));
        assertEquals("Ăn uống", result.get(1).categoryName());
        assertLevel(userId, total, AlertLevel.NEAR);
        assertLevel(userId, byCategory, AlertLevel.NEAR);
        assertLevel(userId, unrelated, AlertLevel.NORMAL);
        assertEquals(List.of("BUDGET_NEAR", "BUDGET_NEAR"), notificationTypes(userId));
        assertTrue(notificationTypes(other).isEmpty());
    }

    @Test
    void changingAmountInSameScopeRaisesOnlyTheNewLevel() {
        long userId = createUser("budget-event-owner@example.com").getId();
        long budget = insertBudget(userId, JANUARY, food, AlertLevel.NEAR);
        long id = insertTransaction(userId, JANUARY, food, TxnType.EXPENSE, 820);

        jdbc.update("UPDATE transactions SET amount = ? WHERE id = ? AND user_id = ?", 1000, id, userId);
        var result = publish(userId, Set.of(key(JANUARY, food)));

        assertEquals(List.of(budget), alertIds(result));
        assertEquals("OVER", result.getFirst().level());
        assertLevel(userId, budget, AlertLevel.OVER);
        assertEquals(List.of("BUDGET_OVER"), notificationTypes(userId));
        assertTrue(publish(userId, Set.of(key(JANUARY, food))).isEmpty());
        assertEquals(List.of("BUDGET_OVER"), notificationTypes(userId));
    }

    @Test
    void deletingExpenseRearmsTheBudgetWithoutSendingADownwardAlert() {
        long userId = createUser("budget-event-owner@example.com").getId();
        long total = insertBudget(userId, JANUARY, null, AlertLevel.OVER);
        long byCategory = insertBudget(userId, JANUARY, food, AlertLevel.OVER);
        long id = insertTransaction(userId, JANUARY, food, TxnType.EXPENSE, 1000);

        jdbc.update("DELETE FROM transactions WHERE id = ? AND user_id = ?", id, userId);
        assertTrue(publish(userId, Set.of(key(JANUARY, food))).isEmpty());

        assertLevel(userId, total, AlertLevel.NORMAL);
        assertLevel(userId, byCategory, AlertLevel.NORMAL);
        assertTrue(notificationTypes(userId).isEmpty());
        insertTransaction(userId, JANUARY, food, TxnType.EXPENSE, 800);
        assertEquals(List.of(total, byCategory), alertIds(publish(userId, Set.of(key(JANUARY, food)))));
        assertEquals(List.of("BUDGET_NEAR", "BUDGET_NEAR"), notificationTypes(userId));
    }

    @ParameterizedTest
    @CsvSource({"true,false", "false,true", "true,true"})
    void movingExpenseRechecksOldAndNewScopes(boolean monthChanged, boolean categoryChanged) {
        long userId = createUser("budget-event-owner@example.com").getId();
        YearMonth destination = monthChanged ? FEBRUARY : JANUARY;
        long newCategory = categoryChanged ? shopping : food;
        long oldByCategory = insertBudget(userId, JANUARY, food, AlertLevel.NEAR);
        long oldTotal = insertBudget(userId, JANUARY, null, AlertLevel.NEAR);
        long newByCategory = insertBudget(userId, destination, newCategory, AlertLevel.NORMAL);
        long newTotal = monthChanged ? insertBudget(userId, destination, null, AlertLevel.NORMAL) : oldTotal;
        long id = insertTransaction(userId, JANUARY, food, TxnType.EXPENSE, 900);

        jdbc.update("UPDATE transactions SET category_id = ?, txn_date = ? WHERE id = ? AND user_id = ?",
                newCategory, destination.atDay(10), id, userId);
        var result = publish(userId, Set.of(key(JANUARY, food), key(destination, newCategory)));

        assertEquals(monthChanged ? List.of(newByCategory, newTotal) : List.of(newByCategory), alertIds(result));
        assertTrue(result.stream().allMatch(alert -> "NEAR".equals(alert.level()) && alert.spent() == 900));
        assertLevel(userId, oldByCategory, AlertLevel.NORMAL);
        assertLevel(userId, oldTotal, monthChanged ? AlertLevel.NORMAL : AlertLevel.NEAR);
        assertLevel(userId, newByCategory, AlertLevel.NEAR);
        assertLevel(userId, newTotal, AlertLevel.NEAR);
        verify(transactions).sumExpense(userId, JANUARY, null);
        assertEquals(result.size(), notificationTypes(userId).size());
    }

    @Test
    void switchingBetweenIncomeAndExpenseUsesOnlyTheExpenseScope() {
        long userId = createUser("budget-event-owner@example.com").getId();
        long income = systemCategoryId("Lương", "INCOME");
        long byCategory = insertBudget(userId, JANUARY, food, AlertLevel.NEAR);
        long id = insertTransaction(userId, JANUARY, food, TxnType.EXPENSE, 900);

        changeType(userId, id, TxnType.INCOME, income);
        assertTrue(publish(userId, Set.of(key(JANUARY, food))).isEmpty());
        assertLevel(userId, byCategory, AlertLevel.NORMAL);
        assertTrue(publish(userId, Set.of()).isEmpty());
        assertTrue(notificationTypes(userId).isEmpty());

        changeType(userId, id, TxnType.EXPENSE, food);
        assertEquals(List.of(byCategory), alertIds(publish(userId, Set.of(key(JANUARY, food)))));
        assertLevel(userId, byCategory, AlertLevel.NEAR);
        assertEquals(List.of("BUDGET_NEAR"), notificationTypes(userId));
    }

    @Test
    void missingMatchingBudgetDoesNotReadSpendingOrTouchOtherUsers() {
        long userId = createUser("budget-event-owner@example.com").getId();
        long other = createUser("budget-event-other@example.com").getId();
        long otherBudget = insertBudget(other, JANUARY, food, AlertLevel.NORMAL);
        insertBudget(userId, JANUARY, shopping, AlertLevel.NORMAL);
        insertBudget(userId, FEBRUARY, food, AlertLevel.NORMAL);
        insertTransaction(userId, JANUARY, food, TxnType.EXPENSE, 900);

        assertTrue(publish(userId, Set.of(key(JANUARY, food))).isEmpty());

        verifyNoInteractions(transactions, categories);
        assertTrue(notificationTypes(userId).isEmpty());
        assertTrue(notificationTypes(other).isEmpty());
        assertLevel(other, otherBudget, AlertLevel.NORMAL);
    }

    @Test
    @Transactional(propagation = Propagation.NOT_SUPPORTED)
    void rejectsPublishingWithoutAnExistingTransaction() {
        var event = new TransactionChangedEvent(Long.MAX_VALUE, Set.of(key(JANUARY, food)));
        assertThrows(IllegalTransactionStateException.class, () -> events.publishEvent(event));
        assertTrue(event.alerts().isEmpty());
        verifyNoInteractions(transactions, categories);
    }

    private List<BudgetAlert> publish(long userId, Set<BudgetKey> affected) {
        var event = new TransactionChangedEvent(userId, affected);
        events.publishEvent(event);
        return event.alerts();
    }

    private BudgetKey key(YearMonth period, long categoryId) {
        return new BudgetKey(period.getYear(), period.getMonthValue(), categoryId);
    }

    private static List<Long> alertIds(List<BudgetAlert> result) {
        return result.stream().map(BudgetAlert::budgetId).toList();
    }

    private long insertBudget(long userId, YearMonth period, Long categoryId, AlertLevel level) {
        jdbc.update("""
                INSERT INTO budgets (user_id, category_id, year, month, limit_amount, last_alert_level)
                VALUES (?, ?, ?, ?, 1000, ?)
                """, userId, categoryId, period.getYear(), period.getMonthValue(), level.name());
        return jdbc.queryForObject("SELECT LAST_INSERT_ID()", Long.class);
    }

    private long insertTransaction(long userId, YearMonth period, long categoryId, TxnType type, long amount) {
        jdbc.update("""
                INSERT INTO transactions (user_id, category_id, type, amount, txn_date)
                VALUES (?, ?, ?, ?, ?)
                """, userId, categoryId, type.name(), amount, period.atDay(10));
        return jdbc.queryForObject("SELECT LAST_INSERT_ID()", Long.class);
    }

    private void changeType(long userId, long id, TxnType type, long categoryId) {
        jdbc.update("UPDATE transactions SET type = ?, category_id = ? WHERE id = ? AND user_id = ?",
                type.name(), categoryId, id, userId);
    }

    private long sumExpenses(long userId, YearMonth period, Long categoryId) {
        return jdbc.queryForObject("""
                SELECT COALESCE(SUM(amount), 0) FROM transactions
                WHERE user_id = ? AND type = 'EXPENSE' AND txn_date >= ? AND txn_date < ?
                  AND (? IS NULL OR category_id = ?)
                """, Long.class, userId, period.atDay(1), period.plusMonths(1).atDay(1), categoryId, categoryId);
    }

    private Category categoryFixture(long id) {
        var category = new Category();
        category.setName(jdbc.queryForObject("SELECT name FROM categories WHERE id = ?", String.class, id));
        return category;
    }

    private void assertLevel(long userId, long id, AlertLevel level) {
        entityManager.flush();
        assertEquals(level.name(), jdbc.queryForObject("SELECT last_alert_level FROM budgets WHERE id = ? AND user_id = ?",
                String.class, id, userId));
    }

    private List<String> notificationTypes(long userId) {
        return jdbc.queryForList("SELECT type FROM notifications WHERE user_id = ? ORDER BY id", String.class, userId);
    }
}
