package com.fintrack.saving;

import com.fintrack.common.exception.AppException;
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
    private final Clock clock;

    public SavingGoalService(
            SavingGoalRepository goalRepository, SavingDepositRepository depositRepository, Clock clock) {
        this.goalRepository = goalRepository;
        this.depositRepository = depositRepository;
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

    @Transactional
    public GoalResponse update(long userId, long goalId, GoalRequest request) {
        LocalDate today = today();
        SavingGoal goal = findOwned(userId, goalId);
        requireFutureDeadline(request.deadline(), today);
        apply(goal, request, today);
        return GoalResponse.from(goal, today);
    }

    /** Xóa thật; các lần nạp bị xóa theo nhờ ON DELETE CASCADE. */
    @Transactional
    public void delete(long userId, long goalId) {
        goalRepository.delete(findOwned(userId, goalId));
    }

    private void apply(SavingGoal goal, GoalRequest request, LocalDate today) {
        goal.setName(request.name().trim());
        goal.setTargetAmount(request.targetAmount());
        goal.setDeadline(request.deadline());
        goal.setStatus(GoalCalculator.status(
                goal.getTargetAmount(), goal.getCurrentAmount(), goal.getDeadline(), today));
    }

    private SavingGoal findOwned(long userId, long goalId) {
        return goalRepository.findByIdAndUserId(goalId, userId)
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Không tìm thấy mục tiêu"));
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
