package com.fintrack.category.dto;

import com.fintrack.category.Category;

/** Danh mục rút gọn, nhúng trong phản hồi của module khác. */
public record CategoryRef(long id, String name, String icon) {
    public static CategoryRef from(Category category) {
        return new CategoryRef(category.getId(), category.getName(), category.getIcon());
    }
}
