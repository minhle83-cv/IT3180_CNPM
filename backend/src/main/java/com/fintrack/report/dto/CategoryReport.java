package com.fintrack.report.dto;

import com.fintrack.category.dto.CategoryRef;

/** percent có một chữ số thập phân. */
public record CategoryReport(CategoryRef category, long amount, double percent) {}
