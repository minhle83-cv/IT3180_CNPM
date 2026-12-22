package com.fintrack.budget;

import java.math.BigInteger;

public record BudgetProgress(long spent, long remaining, BigInteger percent, AlertLevel level) {

    static BudgetProgress calculate(long spent, long limitAmount, int threshold) {
        BigInteger percent = BigInteger.valueOf(spent).multiply(BigInteger.valueOf(100))
                .divide(BigInteger.valueOf(limitAmount));
        AlertLevel level = AlertLevel.NORMAL;
        if (spent >= limitAmount) {
            level = AlertLevel.OVER;
        } else if (percent.intValueExact() >= threshold) {
            level = AlertLevel.NEAR;
        }
        return new BudgetProgress(spent, limitAmount - spent, percent, level);
    }
}
