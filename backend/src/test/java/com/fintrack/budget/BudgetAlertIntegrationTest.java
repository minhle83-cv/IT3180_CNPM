package com.fintrack.budget;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import com.fintrack.category.Category;
import com.fintrack.category.CategoryService;
import com.fintrack.common.event.BudgetAlert;
import com.fintrack.common.event.BudgetKey;
import com.fintrack.support.IntegrationTest;
import com.fintrack.transaction.TransactionQueryService;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import java.time.YearMonth;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

class BudgetAlertIntegrationTest extends IntegrationTest {

    private static final YearMonth JANUARY = YearMonth.of(2026, 1);
    private static final Set<BudgetKey> JANUARY_TOTAL = Set.of(new BudgetKey(2026, 1, 0));

    @Autowired private BudgetAlertService alerts;
    @PersistenceContext private EntityManager entityManager;
    @MockitoBean private TransactionQueryService transactions;
    @MockitoBean private CategoryService categories;

    @ParameterizedTest
    @CsvSource({
        "NORMAL, 0, NORMAL, none",
        "NORMAL, 799, NORMAL, none",
        "NORMAL, 800, NEAR, BUDGET_NEAR",
        "NORMAL, 1000, OVER, BUDGET_OVER",
        "NEAR, 799, NORMAL, none",
        "NEAR, 999, NEAR, none",
        "NEAR, 1000, OVER, BUDGET_OVER",
        "OVER, 799, NORMAL, none",
        "OVER, 800, NEAR, none",
        "OVER, 1001, OVER, none"
    })
    void persistsEachTransitionAndOnlyNotifiesOnIncreases(AlertLevel previous, long spent,
            AlertLevel next, String notificationType) {
        long userId = createUser("budget-alert-owner@example.com").getId();
        long budgetId = insertBudget(userId, null, JANUARY, previous);
        when(transactions.sumExpense(userId, JANUARY, null)).thenReturn(spent);

        List<BudgetAlert> result = alerts.check(userId, JANUARY_TOTAL);

        assertLevel(userId, budgetId, next);
        var notifications = jdbc.queryForList(
                "SELECT type, message, is_read FROM notifications WHERE user_id = ?", userId);
        if ("none".equals(notificationType)) {
            assertTrue(result.isEmpty());
            assertTrue(notifications.isEmpty());
        } else {
            assertEquals(1, result.size());
            assertEquals(1, notifications.size());
            BudgetAlert alert = result.getFirst();
            assertEquals(budgetId, alert.budgetId());
            assertEquals(next.name(), alert.level());
            assertEquals(spent, alert.spent());
            assertEquals(1000, alert.limitAmount());
            assertNull(alert.categoryName());
            assertEquals(notificationType, notifications.getFirst().get("type"));
            assertEquals(alert.message(), notifications.getFirst().get("message"));
            assertEquals(Boolean.FALSE, notifications.getFirst().get("is_read"));
        }
    }

    @Test
    void fallingBelowThresholdAllowsAnotherNearAlertButRetriesDoNot() {
        long userId = createUser("budget-alert-owner@example.com").getId();
        long budgetId = insertBudget(userId, null, JANUARY, AlertLevel.NORMAL);
        when(transactions.sumExpense(userId, JANUARY, null)).thenReturn(800L, 880L, 799L, 800L, 800L);

        assertEquals(List.of("NEAR"), levels(alerts.check(userId, JANUARY_TOTAL)));
        assertTrue(alerts.check(userId, JANUARY_TOTAL).isEmpty());
        assertTrue(alerts.check(userId, JANUARY_TOTAL).isEmpty());
        assertLevel(userId, budgetId, AlertLevel.NORMAL);
        assertEquals(List.of("NEAR"), levels(alerts.check(userId, JANUARY_TOTAL)));
        assertTrue(alerts.check(userId, JANUARY_TOTAL).isEmpty());
        assertLevel(userId, budgetId, AlertLevel.NEAR);
        assertEquals(List.of("BUDGET_NEAR", "BUDGET_NEAR"), notificationTypes(userId));
    }

    @Test
    void appliesNewlyConfiguredThresholdAtTheNextCheck() {
        var user = createUser("budget-alert-owner@example.com");
        long budgetId = insertBudget(user.getId(), null, JANUARY, AlertLevel.NORMAL);
        when(transactions.sumExpense(user.getId(), JANUARY, null)).thenReturn(820L);
        user.setAlertThreshold(85);
        assertTrue(alerts.check(user.getId(), JANUARY_TOTAL).isEmpty());
        assertLevel(user.getId(), budgetId, AlertLevel.NORMAL);

        user.setAlertThreshold(82);
        assertTrue(notificationTypes(user.getId()).isEmpty());
        assertEquals(List.of("NEAR"), levels(alerts.check(user.getId(), JANUARY_TOTAL)));
        assertLevel(user.getId(), budgetId, AlertLevel.NEAR);
    }

    @Test
    void checksOnlyAffectedCategoriesAndTotalInPeriodAndIdOrder() {
        long userId = createUser("budget-alert-owner@example.com").getId();
        long other = createUser("budget-alert-other@example.com").getId();
        long food = systemCategoryId("Ăn uống", "EXPENSE");
        long shopping = systemCategoryId("Mua sắm", "EXPENSE");
        YearMonth february = JANUARY.plusMonths(1);
        long febTotal = insertBudget(userId, null, february, AlertLevel.NORMAL);
        long janFood = insertBudget(userId, food, JANUARY, AlertLevel.NORMAL);
        long janTotal = insertBudget(userId, null, JANUARY, AlertLevel.NORMAL);
        long unaffected = insertBudget(userId, shopping, JANUARY, AlertLevel.NORMAL);
        long otherBudget = insertBudget(other, null, JANUARY, AlertLevel.NORMAL);
        Category hiddenFood = new Category();
        hiddenFood.setName("Ăn uống");
        hiddenFood.setHidden(true);
        when(categories.getByIds(Set.of(food))).thenReturn(Map.of(food, hiddenFood));
        when(transactions.sumExpense(userId, JANUARY, food)).thenReturn(800L);
        when(transactions.sumExpense(userId, JANUARY, null)).thenReturn(1100L);
        when(transactions.sumExpense(userId, february, null)).thenReturn(800L);

        var result = alerts.check(userId, Set.of(
                new BudgetKey(2026, 2, 0), new BudgetKey(2026, 1, 0), new BudgetKey(2026, 1, food)));

        assertEquals(List.of(janFood, janTotal, febTotal), result.stream().map(BudgetAlert::budgetId).toList());
        assertEquals(List.of("NEAR", "OVER", "NEAR"), levels(result));
        assertEquals("Ăn uống", result.getFirst().categoryName());
        assertNull(result.get(1).categoryName());
        assertLevel(userId, unaffected, AlertLevel.NORMAL);
        assertLevel(other, otherBudget, AlertLevel.NORMAL);
        assertTrue(notificationTypes(other).isEmpty());
        var order = inOrder(transactions);
        order.verify(transactions).sumExpense(userId, JANUARY, food);
        order.verify(transactions).sumExpense(userId, JANUARY, null);
        order.verify(transactions).sumExpense(userId, february, null);
        order.verifyNoMoreInteractions();
    }

    @Test
    void emptyKeysOrMissingBudgetsDoNotRequestSpending() {
        long userId = createUser("budget-alert-owner@example.com").getId();
        assertTrue(alerts.check(userId, Set.of()).isEmpty());
        assertTrue(alerts.check(userId, JANUARY_TOTAL).isEmpty());
        verifyNoInteractions(transactions, categories);
    }

    private long insertBudget(long userId, Long categoryId, YearMonth period, AlertLevel level) {
        jdbc.update("""
                INSERT INTO budgets (user_id, category_id, year, month, limit_amount, last_alert_level)
                VALUES (?, ?, ?, ?, 1000, ?)
                """, userId, categoryId, period.getYear(), period.getMonthValue(), level.name());
        return jdbc.queryForObject("SELECT LAST_INSERT_ID()", Long.class);
    }

    private void assertLevel(long userId, long id, AlertLevel expected) {
        entityManager.flush();
        assertEquals(expected.name(), jdbc.queryForObject(
                "SELECT last_alert_level FROM budgets WHERE id = ? AND user_id = ?", String.class, id, userId));
    }

    private List<String> notificationTypes(long userId) {
        return jdbc.queryForList("SELECT type FROM notifications WHERE user_id = ? ORDER BY id", String.class, userId);
    }

    private static List<String> levels(List<BudgetAlert> alerts) {
        return alerts.stream().map(BudgetAlert::level).toList();
    }
}
