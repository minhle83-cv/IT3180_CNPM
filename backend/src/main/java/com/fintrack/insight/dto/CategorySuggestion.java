package com.fintrack.insight.dto;

import com.fintrack.category.dto.CategoryRef;

/** category = null khi không có gợi ý. */
public record CategorySuggestion(CategoryRef category) {}
