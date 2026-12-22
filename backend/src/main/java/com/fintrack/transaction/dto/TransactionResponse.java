package com.fintrack.transaction.dto;

import com.fintrack.category.dto.CategoryRef;
import com.fintrack.common.dto.TxnType;
import com.fintrack.transaction.Transaction;
import java.time.LocalDate;

public record TransactionResponse(
        long id, TxnType type, long amount, LocalDate txnDate, String note, CategoryRef category) {
    public static TransactionResponse from(Transaction transaction, CategoryRef category) {
        return new TransactionResponse(transaction.getId(), transaction.getType(), transaction.getAmount(),
                transaction.getTxnDate(), transaction.getNote(), category);
    }
}
