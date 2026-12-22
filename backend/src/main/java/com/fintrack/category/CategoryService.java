package com.fintrack.category;

import com.fintrack.category.dto.CategoryRequest;
import com.fintrack.category.dto.CategoryUpdateRequest;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Service;

@Service
public class CategoryService {

    /** Danh mục hệ thống hoặc của chính người dùng, chưa ẩn. Không thấy → 404, đã ẩn → 409 CATEGORY_HIDDEN. */
    public Category getUsable(long userId, long categoryId) {
        throw new UnsupportedOperationException("Chưa viết: Minh phụ trách");
    }

    /** Kể cả danh mục đã ẩn, dùng để hiện tên cho dữ liệu cũ. */
    public Map<Long, Category> getByIds(Collection<Long> ids) {
        throw new UnsupportedOperationException("Chưa viết: Minh phụ trách");
    }

    /** Danh mục hệ thống, kể cả đã ẩn. */
    public List<Category> listSystem() {
        throw new UnsupportedOperationException("Chưa viết: Minh phụ trách");
    }

    public Category createSystem(CategoryRequest request) {
        throw new UnsupportedOperationException("Chưa viết: Minh phụ trách");
    }

    /** Báo 409 CATEGORY_PROTECTED với danh mục "Khác" (BR10). */
    public Category updateSystem(long categoryId, CategoryUpdateRequest request) {
        throw new UnsupportedOperationException("Chưa viết: Minh phụ trách");
    }

    public void hideSystem(long categoryId) {
        throw new UnsupportedOperationException("Chưa viết: Minh phụ trách");
    }
}
