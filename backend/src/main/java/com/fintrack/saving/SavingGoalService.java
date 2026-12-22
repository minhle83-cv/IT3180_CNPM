package com.fintrack.saving;

import com.fintrack.common.exception.AppException;
import com.fintrack.notification.NotificationService;
import com.fintrack.notification.NotificationType;
import com.fintrack.saving.dto.DepositRequest;
import com.fintrack.saving.dto.DepositResult;
import com.fintrack.saving.dto.GoalDetailResponse;
import com.fintrack.saving.dto.GoalRequest;
import com.fintrack.saving.dto.GoalResponse;
import java.time.Clock;
import java.time.LocalDate;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Quản lý mục tiêu tiết kiệm (UC10). Mọi truy vấn lọc theo userId lấy từ token. */
@Service
public class SavingGoalService {

    private final SavingGoalRepository goalRepository;
    private final SavingDepositRepository depositRepository;
    private final NotificationService notificationService;
    private final Clock clock;

    public SavingGoalService(
            SavingGoalRepository goalRepository,
            SavingDepositRepository depositRepository,
            NotificationService notificationService,
            Clock clock) {
        this.goalRepository = goalRepository;
        this.depositRepository = depositRepository;
        this.notificationService = notificationService;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public List<GoalResponse> list(long userId) {
        LocalDate today = today();
        return goalRepository.findByUserIdOrderByIdDesc(userId).stream()
                .map(goal -> GoalResponse.from(goal, today))
                .toList();
    }

    @Transactional(readOnly = true)
    public GoalDetailResponse get(long userId, long goalId) {
        SavingGoal goal = findOwned(userId, goalId);
        return GoalDetailResponse.from(
                goal, depositRepository.findByGoalIdOrderByDepositDateDescIdDesc(goal.getId()), today());
    }

    @Transactional
    public GoalResponse create(long userId, GoalRequest request) {
        LocalDate today = today();
        requireFutureDeadline(request.deadline(), today);
        SavingGoal goal = new SavingGoal();
        goal.setUserId(userId);
        apply(goal, request, today);
        return GoalResponse.from(goalRepository.save(goal), today);
    }

    /** Khóa dòng mục tiêu để không ghi đè số tiền của một lần nạp đang chạy song song. */
    @Transactional
    public GoalResponse update(long userId, long goalId, GoalRequest request) {
        LocalDate today = today();
        SavingGoal goal = findOwnedForUpdate(userId, goalId);
        requireFutureDeadline(request.deadline(), today);
        boolean wasCompleted = isCompleted(goal);
        apply(goal, request, today);
        notifyIfJustCompleted(goal, wasCompleted);
        return GoalResponse.from(goal, today);
    }

    /** Xóa thật; các lần nạp bị xóa theo nhờ ON DELETE CASCADE. */
    @Transactional
    public void delete(long userId, long goalId) {
        goalRepository.delete(findOwned(userId, goalId));
    }

    /** Nạp tiền theo ARCHITECTURE.md mục 8.3. Nạp vượt số còn thiếu được chấp nhận. */
    @Transactional
    public DepositResult deposit(long userId, long goalId, DepositRequest request) {
        LocalDate today = today();
        SavingGoal goal = findOwnedForUpdate(userId, goalId);
        if (isCompleted(goal)) {
            throw AppException.conflict("GOAL_COMPLETED", "Mục tiêu đã hoàn thành, không thể nạp thêm");
        }
        SavingDeposit deposit = new SavingDeposit();
        deposit.setGoalId(goal.getId());
        deposit.setAmount(request.amount());
        deposit.setDepositDate(request.depositDate());
        depositRepository.save(deposit);

        goal.setCurrentAmount(goal.getCurrentAmount() + request.amount());
        refreshStatus(goal, today);
        boolean justCompleted = notifyIfJustCompleted(goal, false);
        return new DepositResult(GoalResponse.from(goal, today), justCompleted);
    }

    private boolean notifyIfJustCompleted(SavingGoal goal, boolean wasCompleted) {
        if (wasCompleted || !isCompleted(goal)) {
            return false;
        }
        notificationService.create(
                goal.getUserId(),
                NotificationType.GOAL_COMPLETED,
                "Chúc mừng! Bạn đã hoàn thành mục tiêu \"" + goal.getName() + "\"");
        return true;
    }

    private static boolean isCompleted(SavingGoal goal) {
        return GoalCalculator.remaining(goal.getTargetAmount(), goal.getCurrentAmount()) == 0;
    }

    private void apply(SavingGoal goal, GoalRequest request, LocalDate today) {
        goal.setName(request.name().trim());
        goal.setTargetAmount(request.targetAmount());
        goal.setDeadline(request.deadline());
        refreshStatus(goal, today);
    }

    private static void refreshStatus(SavingGoal goal, LocalDate today) {
        goal.setStatus(GoalCalculator.status(
                goal.getTargetAmount(), goal.getCurrentAmount(), goal.getDeadline(), today));
    }

    private SavingGoal findOwned(long userId, long goalId) {
        return goalRepository.findByIdAndUserId(goalId, userId).orElseThrow(SavingGoalService::goalNotFound);
    }

    private SavingGoal findOwnedForUpdate(long userId, long goalId) {
        return goalRepository.findForUpdate(goalId, userId).orElseThrow(SavingGoalService::goalNotFound);
    }

    private static AppException goalNotFound() {
        return new AppException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Không tìm thấy mục tiêu");
    }

    private static void requireFutureDeadline(LocalDate deadline, LocalDate today) {
        if (!deadline.isAfter(today)) {
            throw new AppException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", "Hạn hoàn thành phải sau hôm nay");
        }
    }

    private LocalDate today() {
        return LocalDate.now(clock);
    }
}
