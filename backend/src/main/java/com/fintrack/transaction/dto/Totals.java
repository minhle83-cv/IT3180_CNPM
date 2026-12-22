package com.fintrack.transaction.dto;

public record Totals(long income, long expense) {
    public long balance() {
        return income - expense;
    }
}
