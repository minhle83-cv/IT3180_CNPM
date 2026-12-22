package com.fintrack.saving;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;

import com.fintrack.notification.NotificationService;
import com.fintrack.notification.NotificationType;
import com.fintrack.saving.dto.DepositRequest;
import com.fintrack.saving.dto.GoalRequest;
import com.fintrack.support.IntegrationTest;
import com.fintrack.user.User;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/** Nhiều request cùng lúc trên một mục tiêu. Dữ liệu được commit thật nên phải tự xóa sau mỗi test. */
@Transactional(propagation = Propagation.NOT_SUPPORTED)
class SavingDepositConcurrencyTest extends IntegrationTest {

    private static final LocalDate DEADLINE = LocalDate.of(2999, 12, 31);
    private static final LocalDate DEPOSIT_DATE = LocalDate.of(2026, 1, 1);

    @Autowired private SavingGoalService goalService;
    @MockitoBean private NotificationService notificationService;

    private User user;

    @BeforeEach
    void setUp() {
        user = createUser("nap-dong-thoi@example.com");
    }

    @AfterEach
    void cleanUp() {
        jdbc.update("DELETE FROM saving_goals WHERE user_id = ?", user.getId());
        jdbc.update("DELETE FROM users WHERE id = ?", user.getId());
    }

    @Test
    void napDongThoi_khongMatTienVaChiBaoHoanThanhMotLan() throws Exception {
        long goalId = createGoal(800_000);
        List<Callable<Boolean>> deposits = new ArrayList<>();
        for (int i = 0; i < 8; i++) {
            deposits.add(() -> deposit(goalId));
        }

        List<Boolean> justCompleted = runTogether(deposits);

        assertThat(currentAmount(goalId)).isEqualTo(800_000);
        assertThat(depositSum(goalId)).isEqualTo(800_000);
        assertThat(justCompleted).containsOnlyOnce(true);
        verify(notificationService, times(1))
                .create(eq(user.getId()), eq(NotificationType.GOAL_COMPLETED), anyString());
    }

    @Test
    void suaMucTieuTrongLucNap_khongGhiDeSoTienVuaNap() throws Exception {
        long goalId = createGoal(100_000_000);
        List<Callable<Boolean>> tasks = new ArrayList<>();
        for (int i = 0; i < 4; i++) {
            String name = "Tên mới " + i;
            tasks.add(() -> deposit(goalId));
            tasks.add(() -> {
                goalService.update(user.getId(), goalId, new GoalRequest(name, 100_000_000L, DEADLINE));
                return false;
            });
        }

        runTogether(tasks);

        assertThat(currentAmount(goalId)).isEqualTo(400_000);
        assertThat(depositSum(goalId)).isEqualTo(400_000);
    }

    private long createGoal(long target) {
        return goalService.create(user.getId(), new GoalRequest("Quỹ chung", target, DEADLINE)).id();
    }

    private boolean deposit(long goalId) {
        return goalService.deposit(user.getId(), goalId, new DepositRequest(100_000L, DEPOSIT_DATE)).justCompleted();
    }

    private long currentAmount(long goalId) {
        return jdbc.queryForObject("SELECT current_amount FROM saving_goals WHERE id = ?", Long.class, goalId);
    }

    private long depositSum(long goalId) {
        return jdbc.queryForObject("SELECT SUM(amount) FROM saving_deposits WHERE goal_id = ?", Long.class, goalId);
    }

    /** Cho mọi luồng xuất phát cùng lúc; lỗi ở bất kỳ luồng nào làm test hỏng. */
    private static List<Boolean> runTogether(List<Callable<Boolean>> tasks) throws Exception {
        CountDownLatch start = new CountDownLatch(1);
        try (ExecutorService pool = Executors.newFixedThreadPool(tasks.size())) {
            List<Future<Boolean>> futures = tasks.stream()
                    .map(task -> pool.submit(() -> {
                        start.await();
                        return task.call();
                    }))
                    .toList();
            start.countDown();
            List<Boolean> results = new ArrayList<>();
            for (Future<Boolean> future : futures) {
                results.add(future.get(30, TimeUnit.SECONDS));
            }
            return results;
        }
    }
}
