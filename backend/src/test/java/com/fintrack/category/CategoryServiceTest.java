package com.fintrack.category;

import static com.fintrack.common.dto.TxnType.EXPENSE;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.fintrack.category.dto.CategoryRequest;
import com.fintrack.category.dto.CategoryUpdateRequest;
import com.fintrack.common.exception.AppException;
import com.fintrack.common.security.AuthUser;
import com.fintrack.support.IntegrationTest;
import com.fintrack.user.User;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;

class CategoryServiceTest extends IntegrationTest {

    @Autowired private CategoryService service;

    private static final CategoryRequest REQUEST = new CategoryRequest("Thể thao", EXPENSE, "bike");
    private static final CategoryUpdateRequest UPDATE = new CategoryUpdateRequest("Đạp xe", "bike", false);

    @Test
    void usableChecksOwnershipBeforeVisibility() {
        User owner = createUser("owner@example.com");
        User other = createUser("other@example.com");
        long id = service.create(owner.getId(), REQUEST).getId();
        long system = systemCategoryId("Ăn uống", "EXPENSE");
        assertThat(service.getUsable(owner.getId(), id).getName()).isEqualTo("Thể thao");
        assertThat(service.getUsable(other.getId(), system).getUserId()).isNull();
        service.hide(owner.getId(), id);
        assertThatThrownBy(() -> service.getUsable(other.getId(), id))
                .isInstanceOf(AppException.class).extracting("code").isEqualTo("NOT_FOUND");
        assertThatThrownBy(() -> service.getUsable(owner.getId(), id))
                .isInstanceOf(AppException.class).extracting("code").isEqualTo("CATEGORY_HIDDEN");
    }

    @Test
    void lookupIncludesHiddenHistoryButOnlyForTheAuthenticatedOwner() {
        User owner = createUser("owner@example.com");
        User other = createUser("other@example.com");
        long ownId = service.create(owner.getId(), REQUEST).getId();
        long otherId = service.create(other.getId(), REQUEST).getId();
        long system = systemCategoryId("Học tập", "EXPENSE");
        service.hide(owner.getId(), ownId);
        service.hideSystem(system);
        var ids = List.of(ownId, otherId, system, system);
        assertThat(service.getByIds(List.of())).isEmpty();
        assertThat(service.getByIds(ids)).containsOnlyKeys(system);
        var principal = new AuthUser(owner.getId(), owner.getRole(), owner.getStatus(), owner.getTokenVersion());
        var context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(UsernamePasswordAuthenticationToken.authenticated(principal, null, List.of()));
        SecurityContextHolder.setContext(context);
        try {
            var categories = service.getByIds(ids);
            assertThat(categories).containsOnlyKeys(ownId, system);
            assertThat(categories.get(ownId).isHidden()).isTrue();
        } finally {
            SecurityContextHolder.clearContext();
        }
    }

    @Test
    void systemOperationsAreScopedAndIncludeHiddenCategories() {
        long personal = service.create(createUser("owner@example.com").getId(), REQUEST).getId();
        long system = service.createSystem(REQUEST).getId();
        assertThat(service.updateSystem(system, UPDATE).getName()).isEqualTo("Đạp xe");
        service.hideSystem(system);
        assertThat(service.listSystem()).allMatch(c -> c.getUserId() == null)
                .anyMatch(c -> c.getId() == system && c.isHidden());
        assertThatThrownBy(() -> service.updateSystem(personal, UPDATE))
                .isInstanceOf(AppException.class).extracting("code").isEqualTo("NOT_FOUND");
        assertThatThrownBy(() -> service.hideSystem(personal))
                .isInstanceOf(AppException.class).extracting("code").isEqualTo("NOT_FOUND");
        assertThatThrownBy(() -> service.createSystem(new CategoryRequest("Đạp xe", EXPENSE, "bike")))
                .isInstanceOf(AppException.class).extracting("code").isEqualTo("CATEGORY_EXISTS");
    }

    @Test
    void cannotEditOrHideProtectedSystemCategories() {
        for (String type : List.of("EXPENSE", "INCOME")) {
            long id = systemCategoryId("Khác", type);
            assertThatThrownBy(() -> service.updateSystem(id, UPDATE))
                    .isInstanceOf(AppException.class).extracting("code").isEqualTo("CATEGORY_PROTECTED");
            assertThatThrownBy(() -> service.hideSystem(id))
                    .isInstanceOf(AppException.class).extracting("code").isEqualTo("CATEGORY_PROTECTED");
        }
    }
}
