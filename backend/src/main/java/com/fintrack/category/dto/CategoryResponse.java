package com.fintrack.category.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.fintrack.category.Category;
import com.fintrack.common.dto.TxnType;

public record CategoryResponse(
        long id, String name, String icon, TxnType type, boolean system, boolean hidden,
        @JsonProperty("protected") boolean protectedCategory) {
    public static CategoryResponse from(Category category) {
        return new CategoryResponse(
                category.getId(), category.getName(), category.getIcon(), category.getType(),
                category.getUserId() == null, category.isHidden(), category.isProtectedCategory());
    }
}
