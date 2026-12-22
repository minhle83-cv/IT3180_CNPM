package com.fintrack.budget.dto;

import com.fintrack.budget.AlertLevel;
import com.fintrack.budget.Budget;
import com.fintrack.budget.BudgetProgress;
import com.fintrack.category.dto.CategoryRef;
import com.fintrack.common.event.BudgetAlert;
import java.math.BigInteger;
import java.util.List;

public record BudgetResponse(
        long id, int month, int year, CategoryRef category, long limitAmount, long spent,
        long remaining, BigInteger percent, AlertLevel level) {

    public static BudgetResponse from(Budget budget, CategoryRef category, BudgetProgress progress) {
        return new BudgetResponse(budget.getId(), budget.getMonth(), budget.getYear(), category,
                budget.getLimitAmount(), progress.spent(), progress.remaining(), progress.percent(), progress.level());
    }

    public record Change(BudgetResponse budget, List<BudgetAlert> alerts) {}

    public record Copy(List<BudgetResponse> budgets, List<BudgetAlert> alerts) {}
}
