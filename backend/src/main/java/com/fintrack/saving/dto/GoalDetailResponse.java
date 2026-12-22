package com.fintrack.saving.dto;

import com.fintrack.saving.GoalStatus;
import com.fintrack.saving.SavingDeposit;
import com.fintrack.saving.SavingGoal;
import java.time.LocalDate;
import java.util.List;

/** Goal & { deposits }, dùng cho GET /api/goals/{id}. */
public record GoalDetailResponse(
        long id,
        String name,
        long targetAmount,
        long currentAmount,
        long remaining,
        long percent,
        LocalDate deadline,
        GoalStatus status,
        long monthlySuggestion,
        List<DepositResponse> deposits) {

    public static GoalDetailResponse from(SavingGoal goal, List<SavingDeposit> deposits, LocalDate today) {
        GoalResponse g = GoalResponse.from(goal, today);
        return new GoalDetailResponse(
                g.id(), g.name(), g.targetAmount(), g.currentAmount(), g.remaining(), g.percent(),
                g.deadline(), g.status(), g.monthlySuggestion(),
                deposits.stream().map(DepositResponse::from).toList());
    }
}
