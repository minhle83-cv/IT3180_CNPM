package com.fintrack.saving.dto;

import com.fintrack.saving.GoalCalculator;
import com.fintrack.saving.GoalStatus;
import com.fintrack.saving.SavingGoal;
import java.time.LocalDate;

/** Kiểu Goal trong docs/api.md mục 2. Trạng thái luôn tính lại theo ngày hôm nay. */
public record GoalResponse(
        long id,
        String name,
        long targetAmount,
        long currentAmount,
        long remaining,
        long percent,
        LocalDate deadline,
        GoalStatus status,
        long monthlySuggestion) {

    public static GoalResponse from(SavingGoal goal, LocalDate today) {
        long target = goal.getTargetAmount();
        long current = goal.getCurrentAmount();
        return new GoalResponse(
                goal.getId(),
                goal.getName(),
                target,
                current,
                GoalCalculator.remaining(target, current),
                GoalCalculator.percent(target, current),
                goal.getDeadline(),
                GoalCalculator.status(target, current, goal.getDeadline(), today),
                GoalCalculator.monthlySuggestion(target, current, goal.getDeadline(), today));
    }
}
