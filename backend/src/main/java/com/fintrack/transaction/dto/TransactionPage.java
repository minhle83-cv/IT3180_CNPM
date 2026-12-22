package com.fintrack.transaction.dto;

import java.util.List;
import org.springframework.data.domain.Page;

public record TransactionPage(List<TransactionResponse> items, int page, int size, long totalItems, int totalPages,
                              long totalIncome, long totalExpense) {
    public static TransactionPage from(Page<TransactionResponse> page, long totalIncome, long totalExpense) {
        return new TransactionPage(page.getContent(), page.getNumber(), page.getSize(), page.getTotalElements(),
                page.getTotalPages(), totalIncome, totalExpense);
    }
}
