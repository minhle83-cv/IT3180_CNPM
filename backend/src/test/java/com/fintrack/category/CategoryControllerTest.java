package com.fintrack.category;

import static com.fintrack.common.dto.TxnType.EXPENSE;
import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.not;
import static org.springframework.http.MediaType.APPLICATION_JSON;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fintrack.category.dto.CategoryRequest;
import com.fintrack.support.IntegrationTest;
import com.fintrack.user.User;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

class CategoryControllerTest extends IntegrationTest {

    private static final String API = "/api/categories";
    private static final String CREATE = """
            {"name":"Cà phê","type":"EXPENSE","icon":"coffee"}
            """;
    private static final String UPDATE = """
            {"name":"Đồ uống","icon":"cup-soda","hidden":false}
            """;

    @Autowired private CategoryService service;
    private User owner;
    private String token;

    @BeforeEach
    void setUp() {
        owner = createUser("owner@example.com");
        token = bearer(owner);
    }

    private long personal(String name) {
        return service.create(owner.getId(), new CategoryRequest(name, EXPENSE, "coffee")).getId();
    }

    @Test
    void createReturnsPersonalCategoryAndAllowsSameNameForAnotherUserOrType() throws Exception {
        mvc.perform(post(API).header("Authorization", token).contentType(APPLICATION_JSON).content(CREATE))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.id").isNumber())
                .andExpect(jsonPath("$.data.name").value("Cà phê"))
                .andExpect(jsonPath("$.data.icon").value("coffee"))
                .andExpect(jsonPath("$.data.type").value("EXPENSE"))
                .andExpect(jsonPath("$.data.system").value(false))
                .andExpect(jsonPath("$.data.hidden").value(false))
                .andExpect(jsonPath("$.data.protected").value(false))
                .andExpect(jsonPath("$.data.userId").doesNotExist());
        mvc.perform(post(API).header("Authorization", bearer(createUser("other@example.com")))
                        .contentType(APPLICATION_JSON).content(CREATE))
                .andExpect(status().isCreated());
        mvc.perform(post(API).header("Authorization", token).contentType(APPLICATION_JSON)
                        .content(CREATE.replace("EXPENSE", "INCOME")))
                .andExpect(status().isCreated());
        mvc.perform(get(API).header("Authorization", token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[?(@.name == 'Cà phê')]", hasSize(2)));
    }

    @Test
    void listFiltersByOwnerTypeAndVisibility() throws Exception {
        long id = personal("Cà phê");
        String other = bearer(createUser("other@example.com"));
        service.hideSystem(systemCategoryId("Mua sắm", "EXPENSE"));
        mvc.perform(get(API).header("Authorization", token).param("type", "EXPENSE"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[*].name", hasItem("Ăn uống")))
                .andExpect(jsonPath("$.data[*].name", hasItem("Cà phê")))
                .andExpect(jsonPath("$.data[*].type", not(hasItem("INCOME"))))
                .andExpect(jsonPath("$.data[*].name", not(hasItem("Mua sắm"))));
        mvc.perform(get(API).header("Authorization", other).param("userId", owner.getId().toString()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[*].name", not(hasItem("Cà phê"))));
        mvc.perform(delete(API + "/{id}", id).header("Authorization", token))
                .andExpect(status().isNoContent()).andExpect(content().string(""));
        mvc.perform(get(API).header("Authorization", token))
                .andExpect(jsonPath("$.data[*].name", not(hasItem("Cà phê"))));
        mvc.perform(get(API).header("Authorization", token).param("includeHidden", "true"))
                .andExpect(jsonPath("$.data[?(@.hidden == true)].name", hasItem("Cà phê")))
                .andExpect(jsonPath("$.data[*].name", not(hasItem("Mua sắm"))));
        mvc.perform(get(API).header("Authorization", other).param("includeHidden", "true"))
                .andExpect(jsonPath("$.data[*].name", not(hasItem("Cà phê"))));
        mvc.perform(put(API + "/{id}", id).header("Authorization", token)
                        .contentType(APPLICATION_JSON).content(UPDATE))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.id").value(id))
                .andExpect(jsonPath("$.data.name").value("Đồ uống"))
                .andExpect(jsonPath("$.data.icon").value("cup-soda"))
                .andExpect(jsonPath("$.data.type").value("EXPENSE"))
                .andExpect(jsonPath("$.data.hidden").value(false));
        assertThat(jdbc.queryForObject("SELECT name FROM categories WHERE id = ? AND user_id = ? AND NOT is_hidden",
                String.class, id, owner.getId())).isEqualTo("Đồ uống");
    }

    @Test
    void cannotEditOrHideAnotherUsersOrSystemCategory() throws Exception {
        String other = bearer(createUser("other@example.com"));
        for (long id : new long[] {personal("Cà phê"), systemCategoryId("Khác", "EXPENSE"), -1}) {
            mvc.perform(put(API + "/{id}", id).header("Authorization", other)
                            .contentType(APPLICATION_JSON).content(UPDATE))
                    .andExpect(status().isNotFound()).andExpect(jsonPath("$.code").value("NOT_FOUND"));
            mvc.perform(delete(API + "/{id}", id).header("Authorization", other))
                    .andExpect(status().isNotFound()).andExpect(jsonPath("$.code").value("NOT_FOUND"));
        }
    }

    @Test
    void nameConflictIncludesHiddenCategoriesAndIgnoresCase() throws Exception {
        long id = personal("Cà phê");
        long second = personal("Trà");
        service.hide(owner.getId(), id);
        mvc.perform(post(API).header("Authorization", token).contentType(APPLICATION_JSON).content(CREATE))
                .andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("CATEGORY_EXISTS"));
        mvc.perform(put(API + "/{id}", second).header("Authorization", token)
                        .contentType(APPLICATION_JSON).content(UPDATE.replace("Đồ uống", "CÀ PHÊ")))
                .andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("CATEGORY_EXISTS"));
    }

    @Test
    void rejectsInvalidInputAndMissingAuthentication() throws Exception {
        mvc.perform(get(API)).andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("UNAUTHENTICATED"));
        mvc.perform(get(API).header("Authorization", token).param("type", "OTHER"))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("VALIDATION_ERROR"));
        mvc.perform(post(API).header("Authorization", token).contentType(APPLICATION_JSON).content("{}"))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.errors.name").exists()).andExpect(jsonPath("$.errors.type").exists())
                .andExpect(jsonPath("$.errors.icon").exists());
        mvc.perform(put(API + "/{id}", personal("Trà")).header("Authorization", token)
                        .contentType(APPLICATION_JSON).content(UPDATE.replace("Đồ uống", "a".repeat(51))))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.errors.name").exists());
    }
}
