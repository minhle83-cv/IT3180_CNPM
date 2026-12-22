package com.fintrack.transaction.dto;

/** period là yyyy-MM-dd hoặc yyyy-MM, tùy GroupBy. */
public record PeriodSum(String period, long income, long expense) {}
