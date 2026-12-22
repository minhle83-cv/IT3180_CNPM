package com.fintrack.budget;

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.math.BigInteger;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

class BudgetProgressTest {

    @ParameterizedTest
    @CsvSource({
        "0, 80, 1000, 0, NORMAL",
        "799, 80, 201, 79, NORMAL",
        "800, 80, 200, 80, NEAR",
        "990, 99, 10, 99, NEAR",
        "1000, 80, 0, 100, OVER",
        "1200, 80, -200, 120, OVER"
    })
    void computesRemainingAndFloorsPercentage(long spent, int threshold, long remaining, long percent, AlertLevel level) {
        assertEquals(new BudgetProgress(spent, remaining, BigInteger.valueOf(percent), level),
                BudgetProgress.calculate(spent, 1000, threshold));
    }

    @Test
    void doesNotOverflowForLargeSpending() {
        BudgetProgress progress = BudgetProgress.calculate(Long.MAX_VALUE, 1, 80);
        assertEquals(new BigInteger("922337203685477580700"), progress.percent());
        assertEquals(1 - Long.MAX_VALUE, progress.remaining());
        assertEquals(AlertLevel.OVER, progress.level());
    }
}
