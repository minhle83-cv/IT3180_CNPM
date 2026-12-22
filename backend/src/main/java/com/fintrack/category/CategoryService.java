package com.fintrack.category;

import com.fintrack.category.dto.CategoryRequest;
import com.fintrack.category.dto.CategoryUpdateRequest;
import com.fintrack.common.dto.TxnType;
import com.fintrack.common.exception.AppException;
import com.fintrack.common.security.AuthUser;
import java.sql.SQLException;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class CategoryService {

    private final CategoryRepository repository;

    public CategoryService(CategoryRepository repository) {
        this.repository = repository;
    }

    List<Category> list(long userId, TxnType type, boolean includeHidden) {
        return repository.listVisible(userId, type, includeHidden);
    }

    @Transactional
    Category create(long userId, CategoryRequest request) {
        return createFor(userId, request);
    }

    @Transactional
    Category update(long userId, long id, CategoryUpdateRequest request) {
        return updateFor(userId, id, request);
    }

    @Transactional
    void hide(long userId, long id) {
        editable(userId, id).setHidden(true);
    }

    /** Danh mục hệ thống hoặc của chính người dùng, chưa ẩn. Không thấy → 404, đã ẩn → 409 CATEGORY_HIDDEN. */
    public Category getUsable(long userId, long categoryId) {
        Category category = repository.findAccessible(userId, categoryId).orElseThrow(AppException::notFound);
        if (category.isHidden()) {
            throw AppException.conflict("CATEGORY_HIDDEN", "Danh mục đã bị ẩn");
        }
        return category;
    }

    /** Kể cả danh mục đã ẩn, dùng để hiện tên cho dữ liệu cũ. */
    public Map<Long, Category> getByIds(Collection<Long> ids) {
        if (ids.isEmpty()) {
            return Map.of();
        }
        // Chữ ký dùng chung không nhận userId. Không có người dùng thì chỉ đọc danh mục hệ thống.
        var auth = SecurityContextHolder.getContext().getAuthentication();
        Long userId = auth != null && auth.getPrincipal() instanceof AuthUser user ? user.id() : null;
        return repository.findAccessibleByIds(userId, ids).stream()
                .collect(Collectors.toMap(Category::getId, Function.identity()));
    }

    /** Danh mục hệ thống, kể cả đã ẩn. */
    public List<Category> listSystem() {
        return repository.findByUserIdIsNullOrderById();
    }

    @Transactional
    public Category createSystem(CategoryRequest request) {
        return createFor(null, request);
    }

    /** Báo 409 CATEGORY_PROTECTED với danh mục "Khác" (BR10). */
    @Transactional
    public Category updateSystem(long categoryId, CategoryUpdateRequest request) {
        return updateFor(null, categoryId, request);
    }

    @Transactional
    public void hideSystem(long categoryId) {
        editable(null, categoryId).setHidden(true);
    }

    private Category editable(Long ownerId, long id) {
        Category category = repository.findByIdAndUserId(id, ownerId).orElseThrow(AppException::notFound);
        if (category.isProtectedCategory()) {
            throw AppException.conflict("CATEGORY_PROTECTED", "Không thể sửa hoặc ẩn danh mục được bảo vệ");
        }
        return category;
    }

    private Category createFor(Long ownerId, CategoryRequest request) {
        Category category = new Category();
        category.setUserId(ownerId);
        category.setType(request.type());
        return save(category, request.name(), request.icon());
    }

    private Category updateFor(Long ownerId, long id, CategoryUpdateRequest request) {
        Category category = editable(ownerId, id);
        category.setHidden(request.hidden());
        return save(category, request.name(), request.icon());
    }

    private Category save(Category category, String name, String icon) {
        String normalized = name.strip();
        var existing = repository.findByUserIdAndTypeAndName(category.getUserId(), category.getType(), normalized);
        if (existing.isPresent() && !existing.get().getId().equals(category.getId())) {
            throw duplicateName();
        }
        category.setName(normalized);
        category.setIcon(icon.strip());
        try {
            return repository.saveAndFlush(category);
        } catch (DataIntegrityViolationException ex) {
            // Hai yêu cầu đồng thời có thể cùng vượt qua bước kiểm tra tên.
            if (ex.getMostSpecificCause() instanceof SQLException sql && sql.getErrorCode() == 1062) {
                throw duplicateName();
            }
            throw ex;
        }
    }

    private static AppException duplicateName() {
        return AppException.conflict("CATEGORY_EXISTS", "Tên danh mục đã tồn tại trong loại này");
    }
}
