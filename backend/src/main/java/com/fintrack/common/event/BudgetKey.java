package com.fintrack.common.event;

/** Một tháng và danh mục Chi bị ảnh hưởng. */
public record BudgetKey(int year, int month, long categoryId) {}
