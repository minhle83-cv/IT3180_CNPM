package com.fintrack.saving.dto;

import com.fintrack.saving.SavingDeposit;
import java.time.LocalDate;

public record DepositResponse(long id, long amount, LocalDate depositDate) {
    public static DepositResponse from(SavingDeposit deposit) {
        return new DepositResponse(deposit.getId(), deposit.getAmount(), deposit.getDepositDate());
    }
}
