package com.fintrack.budget;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertInstanceOf;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.when;

import com.fintrack.budget.dto.BudgetResponse;
import com.fintrack.common.exception.AppException;
import com.fintrack.support.IntegrationTest;
import com.fintrack.transaction.TransactionQueryService;
import com.fintrack.user.UserService;
import java.time.YearMonth;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.concurrent.atomic.AtomicLong;
import org.hibernate.resource.jdbc.spi.StatementInspector;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.hibernate.autoconfigure.HibernatePropertiesCustomizer;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

@Import(BudgetCreateConcurrencyTest.LockConfiguration.class)
@Transactional(propagation = Propagation.NOT_SUPPORTED)
class BudgetCreateConcurrencyTest extends IntegrationTest {

    private static final YearMonth PERIOD = YearMonth.of(2099, 11);
    private static final int TIMEOUT_SECONDS = 15;

    @Autowired private BudgetService budgets;
    @Autowired private PlatformTransactionManager transactionManager;
    @Autowired private CreateSchedule schedule;
    @MockitoBean private TransactionQueryService transactions;
    @MockitoSpyBean private UserService users;

    private long userId;

    @BeforeEach
    void createFixture() {
        assertEquals("fintrack_test", jdbc.queryForObject("SELECT DATABASE()", String.class));
        userId = createUser(UUID.randomUUID() + "@budget-create-lock.invalid").getId();
    }

    @AfterEach
    void deleteFixture() {
        if (userId != 0) {
            transaction().executeWithoutResult(status -> {
                jdbc.update("DELETE FROM notifications WHERE user_id = ?", userId);
                jdbc.update("DELETE FROM budgets WHERE user_id = ?", userId);
                jdbc.update("DELETE FROM users WHERE id = ?", userId);
            });
            assertEquals(0, jdbc.queryForObject("SELECT COUNT(*) FROM users WHERE id = ?", Integer.class, userId));
        }
    }

    @Test
    void concurrentTotalCreatesOneBudgetAndOneAlertEvenWhenTheLockingQueryScansThePrimaryIndex() throws Exception {
        when(transactions.sumExpense(userId, PERIOD, null)).thenReturn(800L);
        doAnswer(invocation -> {
            if (schedule.attempt.get() == Attempt.FIRST) {
                schedule.firstInserted.countDown();
                await(schedule.releaseFirst);
            }
            return 80;
        }).when(users).getAlertThreshold(userId);
        int initialWaits = currentRowLockWaits();
        var workers = Executors.newFixedThreadPool(2);
        try {
            var first = workers.submit(() -> create(Attempt.FIRST));
            var second = workers.submit(() -> create(Attempt.SECOND));
            await(schedule.firstInserted);
            awaitCompetingInsert(initialWaits);
            schedule.releaseFirst.countDown();

            var created = first.get(TIMEOUT_SECONDS, TimeUnit.SECONDS);
            assertEquals("NEAR", created.alerts().getFirst().level());
            var duplicate = assertThrows(ExecutionException.class, () -> second.get(TIMEOUT_SECONDS, TimeUnit.SECONDS));
            assertEquals("BUDGET_EXISTS", assertInstanceOf(AppException.class, duplicate.getCause()).getCode());
            assertEquals(List.of("NEAR"), jdbc.queryForList("""
                    SELECT last_alert_level FROM budgets WHERE user_id = ? AND year = 2099 AND month = 11
                    AND category_id IS NULL
                    """, String.class, userId));
            assertEquals(List.of("BUDGET_NEAR"),
                    jdbc.queryForList("SELECT type FROM notifications WHERE user_id = ?", String.class, userId));
            assertEquals(2, schedule.primaryLockReads.get(), "Only the two pre-insert locking reads should run");
        } finally {
            schedule.secondAtInsert.countDown();
            schedule.firstInserted.countDown();
            schedule.releaseFirst.countDown();
            workers.shutdownNow();
            assertTrue(workers.awaitTermination(TIMEOUT_SECONDS, TimeUnit.SECONDS));
        }
    }

    @Test
    void rollbackDiscardsTheNewBudgetAndNotificationBeforeASecondAttempt() {
        when(transactions.sumExpense(userId, PERIOD, null)).thenReturn(800L);
        var failure = new IllegalStateException("Lỗi sau khi tạo ngân sách trong test");

        var thrown = assertThrows(IllegalStateException.class, () -> transaction().executeWithoutResult(status -> {
            assertEquals("NEAR", budgets.create(userId, PERIOD, null, 1000).alerts().getFirst().level());
            assertEquals(1, jdbc.queryForObject("SELECT COUNT(*) FROM notifications WHERE user_id = ?", Integer.class, userId));
            throw failure;
        }));

        assertSame(failure, thrown);
        assertEquals(0, jdbc.queryForObject("SELECT COUNT(*) FROM budgets WHERE user_id = ?", Integer.class, userId));
        assertEquals(0, jdbc.queryForObject("SELECT COUNT(*) FROM notifications WHERE user_id = ?", Integer.class, userId));
        assertEquals("NEAR", budgets.create(userId, PERIOD, null, 1000).alerts().getFirst().level());
        assertEquals(List.of("BUDGET_NEAR"),
                jdbc.queryForList("SELECT type FROM notifications WHERE user_id = ?", String.class, userId));
    }

    private BudgetResponse.Change create(Attempt attempt) {
        schedule.attempt.set(attempt);
        try {
            return transaction().execute(status -> {
                if (attempt == Attempt.SECOND) {
                    schedule.secondConnection.set(jdbc.queryForObject("SELECT CONNECTION_ID()", Long.class));
                }
                return budgets.create(userId, PERIOD, null, 1000);
            });
        } finally {
            schedule.attempt.remove();
        }
    }

    private void awaitCompetingInsert(int initialWaits) throws InterruptedException {
        long deadline = System.nanoTime() + TimeUnit.SECONDS.toNanos(TIMEOUT_SECONDS);
        while (System.nanoTime() < deadline) {
            boolean inserting = Boolean.TRUE.equals(jdbc.query("SHOW FULL PROCESSLIST", result -> {
                while (result.next()) {
                    String sql = result.getString("Info");
                    if (result.getLong("Id") == schedule.secondConnection.get() && sql != null && isInsert(sql)) {
                        return true;
                    }
                }
                return false;
            }));
            if (inserting && currentRowLockWaits() > initialWaits) {
                return;
            }
            Thread.sleep(20);
        }
        throw new AssertionError("The competing insert did not reach the row-lock wait");
    }

    private int currentRowLockWaits() {
        return jdbc.queryForObject("SHOW GLOBAL STATUS LIKE 'Innodb_row_lock_current_waits'",
                (row, rowNumber) -> row.getInt(2));
    }

    private TransactionTemplate transaction() {
        var transaction = new TransactionTemplate(transactionManager);
        transaction.setIsolationLevel(TransactionDefinition.ISOLATION_READ_COMMITTED);
        return transaction;
    }

    private static void await(CountDownLatch latch) {
        try {
            assertTrue(latch.await(TIMEOUT_SECONDS, TimeUnit.SECONDS), "Timed out waiting for the competing request");
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            throw new AssertionError(ex);
        }
    }

    private static boolean isInsert(String sql) {
        return sql.stripLeading().toLowerCase(Locale.ROOT).startsWith("insert into budgets ");
    }

    private enum Attempt { FIRST, SECOND }

    @TestConfiguration(proxyBeanMethods = false)
    static class LockConfiguration {

        @Bean
        CreateSchedule createSchedule() {
            return new CreateSchedule();
        }

        @Bean
        HibernatePropertiesCustomizer forceLockPlan(CreateSchedule schedule) {
            return properties -> properties.put("hibernate.session_factory.statement_inspector", schedule);
        }
    }

    static final class CreateSchedule implements StatementInspector {

        private final ThreadLocal<Attempt> attempt = new ThreadLocal<>();
        private final AtomicLong secondConnection = new AtomicLong();
        private final AtomicInteger primaryLockReads = new AtomicInteger();
        private final CountDownLatch secondAtInsert = new CountDownLatch(1);
        private final CountDownLatch firstInserted = new CountDownLatch(1);
        private final CountDownLatch releaseFirst = new CountDownLatch(1);

        @Override
        public String inspect(String sql) {
            Attempt current = attempt.get();
            if (current == null) {
                return sql;
            }
            if (isInsert(sql)) {
                if (current == Attempt.FIRST) {
                    await(secondAtInsert);
                } else {
                    secondAtInsert.countDown();
                    await(firstInserted);
                }
            }
            if (sql.contains(" for update")) {
                // Ép kế hoạch quét PRIMARY có thể khóa bản ghi chưa commit trước khi lọc phạm vi.
                String forced = sql.replaceFirst("from budgets (\\w+) where", "from budgets $1 force index (PRIMARY) where");
                if (!forced.equals(sql)) {
                    primaryLockReads.incrementAndGet();
                }
                return forced;
            }
            return sql;
        }
    }
}
