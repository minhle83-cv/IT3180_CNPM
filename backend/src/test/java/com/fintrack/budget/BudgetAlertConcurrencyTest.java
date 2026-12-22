package com.fintrack.budget;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertInstanceOf;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.when;

import com.fintrack.common.event.BudgetAlert;
import com.fintrack.common.event.BudgetKey;
import com.fintrack.common.event.TransactionChangedEvent;
import com.fintrack.support.IntegrationTest;
import com.fintrack.transaction.TransactionQueryService;
import java.sql.SQLException;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.dao.DataAccessException;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

@Transactional(propagation = Propagation.NOT_SUPPORTED)
class BudgetAlertConcurrencyTest extends IntegrationTest {

    private static final YearMonth PERIOD = YearMonth.of(2026, 1);
    private static final Set<BudgetKey> TOTAL = Set.of(new BudgetKey(2026, 1, 0));
    private static final long TIMEOUT_SECONDS = 12;

    @Autowired private ApplicationEventPublisher events;
    @Autowired private BudgetService budgetService;
    @Autowired private PlatformTransactionManager transactionManager;
    @MockitoBean private TransactionQueryService transactions;

    private long userId;
    private long categoryId;
    private long budgetId;

    @BeforeEach
    void createCommittedFixtures() {
        assertEquals("fintrack_test", jdbc.queryForObject("SELECT DATABASE()", String.class));
        userId = createUser(UUID.randomUUID() + "@budget-alert-concurrency.invalid").getId();
        categoryId = systemCategoryId("Ăn uống", "EXPENSE");
        jdbc.update("INSERT INTO budgets (user_id, month, year, limit_amount) VALUES (?, 1, 2026, 1000)", userId);
        budgetId = jdbc.queryForObject("SELECT id FROM budgets WHERE user_id = ?", Long.class, userId);
    }

    @AfterEach
    void deleteCommittedFixtures() {
        if (userId == 0) {
            return;
        }
        inTransaction().executeWithoutResult(status -> {
            jdbc.update("DELETE FROM notifications WHERE user_id = ?", userId);
            jdbc.update("DELETE FROM transactions WHERE user_id = ?", userId);
            jdbc.update("DELETE FROM budgets WHERE user_id = ?", userId);
            jdbc.update("DELETE FROM users WHERE id = ?", userId);
        });
        assertEquals(0, jdbc.queryForObject("SELECT COUNT(*) FROM users WHERE id = ?", Integer.class, userId));
    }

    @Test
    void concurrentTransactionEventsLockBeforeSummingAndNotifyOnlyOnce() throws Exception {
        var firstHasLock = new CountDownLatch(1);
        var releaseFirst = new CountDownLatch(1);
        var secondHasRead = new CountDownLatch(1);
        var reads = new AtomicInteger();
        var observed = new CopyOnWriteArrayList<Long>();
        when(transactions.sumExpense(userId, PERIOD, null)).thenAnswer(invocation -> {
            if (reads.incrementAndGet() == 1) {
                firstHasLock.countDown();
                await(releaseFirst);
            }
            long spent = sumTestExpenses();
            observed.add(spent);
            return spent;
        });
        var workers = Executors.newFixedThreadPool(2);
        try {
            var first = workers.submit(() -> inTransaction().execute(status -> {
                addExpense(800);
                return publish();
            }));
            await(firstHasLock);

            var lockError = assertThrows(DataAccessException.class, () -> inTransaction().executeWithoutResult(status ->
                    jdbc.queryForObject("SELECT id FROM budgets WHERE id = ? AND user_id = ? FOR UPDATE NOWAIT",
                            Long.class, budgetId, userId)));
            assertEquals(3572, assertInstanceOf(SQLException.class, lockError.getMostSpecificCause()).getErrorCode());

            var second = workers.submit(() -> inTransaction().execute(status -> {
                assertEquals("READ-COMMITTED", jdbc.queryForObject("SELECT @@transaction_isolation", String.class));
                addExpense(50);
                assertEquals(50, sumTestExpenses());
                secondHasRead.countDown();
                return publish();
            }));
            await(secondHasRead);
            releaseFirst.countDown();

            var firstResult = first.get(TIMEOUT_SECONDS, TimeUnit.SECONDS);
            assertEquals(1, firstResult.size());
            assertEquals("NEAR", firstResult.getFirst().level());
            assertTrue(second.get(TIMEOUT_SECONDS, TimeUnit.SECONDS).isEmpty());
            assertEquals(List.of(800L, 850L), observed);
            assertEquals(850, sumTestExpenses());
            assertEquals("NEAR", lastLevel());
            assertEquals(List.of("BUDGET_NEAR"), notificationTypes());
        } finally {
            releaseFirst.countDown();
            workers.shutdownNow();
            assertTrue(workers.awaitTermination(TIMEOUT_SECONDS, TimeUnit.SECONDS));
        }
    }

    @Test
    void concurrentLimitUpdatesUseTheStateFromTheLockedRow() throws Exception {
        when(transactions.sumExpense(userId, PERIOD, null)).thenReturn(800L);
        var start = new CountDownLatch(1);
        try (var workers = Executors.newFixedThreadPool(2)) {
            var first = workers.submit(() -> {
                await(start);
                return budgetService.update(userId, budgetId, 1000);
            });
            var second = workers.submit(() -> {
                await(start);
                return budgetService.update(userId, budgetId, 1000);
            });
            start.countDown();
            assertEquals(1, first.get(TIMEOUT_SECONDS, TimeUnit.SECONDS).alerts().size()
                    + second.get(TIMEOUT_SECONDS, TimeUnit.SECONDS).alerts().size());
        }
        assertEquals("NEAR", lastLevel());
        assertEquals(List.of("BUDGET_NEAR"), notificationTypes());
    }

    @Test
    void rollsBackExpenseAlertLevelAndNotificationTogetherAfterPublishing() {
        when(transactions.sumExpense(userId, PERIOD, null)).thenAnswer(invocation -> sumTestExpenses());

        inTransaction().executeWithoutResult(status -> {
            addExpense(1000);
            assertEquals("OVER", publish().getFirst().level());
            assertEquals(List.of("BUDGET_OVER"), notificationTypes());
            status.setRollbackOnly();
        });

        assertEquals(0, sumTestExpenses());
        assertEquals("NORMAL", lastLevel());
        assertTrue(notificationTypes().isEmpty());
    }

    @Test
    void listenerFailurePropagatesAndRollsBackThePublisherWrite() {
        var failure = new IllegalStateException("Không đọc được tổng chi trong test");
        when(transactions.sumExpense(userId, PERIOD, null)).thenThrow(failure);

        var thrown = assertThrows(IllegalStateException.class, () -> inTransaction().executeWithoutResult(status -> {
            addExpense(800);
            publish();
        }));

        assertEquals(failure, thrown);
        assertEquals(0, sumTestExpenses());
        assertEquals("NORMAL", lastLevel());
        assertTrue(notificationTypes().isEmpty());
    }

    private List<BudgetAlert> publish() {
        var event = new TransactionChangedEvent(userId, TOTAL);
        events.publishEvent(event);
        return event.alerts();
    }

    private TransactionTemplate inTransaction() {
        return new TransactionTemplate(transactionManager);
    }

    private void addExpense(long amount) {
        jdbc.update("""
                INSERT INTO transactions (user_id, category_id, type, amount, txn_date, note)
                VALUES (?, ?, 'EXPENSE', ?, ?, ?)
                """, userId, categoryId, amount, LocalDate.of(2026, 1, 10), "Thử cảnh báo");
    }

    private long sumTestExpenses() {
        return jdbc.queryForObject("""
                SELECT COALESCE(SUM(amount), 0) FROM transactions
                WHERE user_id = ? AND type = 'EXPENSE' AND txn_date >= ? AND txn_date < ?
                """, Long.class, userId, PERIOD.atDay(1), PERIOD.plusMonths(1).atDay(1));
    }

    private String lastLevel() {
        return jdbc.queryForObject("SELECT last_alert_level FROM budgets WHERE id = ? AND user_id = ?",
                String.class, budgetId, userId);
    }

    private List<String> notificationTypes() {
        return jdbc.queryForList("SELECT type FROM notifications WHERE user_id = ? ORDER BY id", String.class, userId);
    }

    private static void await(CountDownLatch latch) {
        try {
            assertTrue(latch.await(TIMEOUT_SECONDS, TimeUnit.SECONDS), "Timed out waiting for the other transaction");
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            throw new AssertionError(ex);
        }
    }
}
