package com.fintrack.budget;

import static org.hamcrest.Matchers.nullValue;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertInstanceOf;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fintrack.category.Category;
import com.fintrack.category.CategoryService;
import com.fintrack.common.dto.TxnType;
import com.fintrack.common.event.BudgetKey;
import com.fintrack.common.exception.AppException;
import com.fintrack.support.IntegrationTest;
import com.fintrack.transaction.TransactionQueryService;
import java.sql.SQLException;
import java.time.YearMonth;
import java.util.Map;
import java.util.Set;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.dao.DataAccessException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;
import org.springframework.test.util.ReflectionTestUtils;

class BudgetIntegrationTest extends IntegrationTest {

    private static final String BUDGETS = "/api/budgets";
    private static final String COPY = BUDGETS + "/copy";
    private static final String ITEM = BUDGETS + "/{id}";
    private static final YearMonth JANUARY = YearMonth.of(2026, 1);
    private static final String JANUARY_BODY = "{\"month\":1,\"year\":2026}";

    @MockitoBean private CategoryService categories;
    @MockitoBean private TransactionQueryService transactions;
    @MockitoSpyBean private BudgetAlertService alerts;

    @Test
    void createsTotalWithMaximumLimitAndChecksAlerts() throws Exception {
        var user = createUser("budget-owner@example.com");

        mvc.perform(post(BUDGETS).header("Authorization", bearer(user)).contentType(MediaType.APPLICATION_JSON)
                        .content(createBody(null, 999_999_999_999L)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.budget.category").value(nullValue()))
                .andExpect(jsonPath("$.data.budget.limitAmount").value(999_999_999_999L))
                .andExpect(jsonPath("$.data.budget.level").value("NORMAL"))
                .andExpect(jsonPath("$.data.alerts").isEmpty());
        verify(alerts).checkLocked(eq(user.getId()), eq(JANUARY), argThat(locked ->
                locked.size() == 1 && locked.getFirst().getCategoryId() == null && locked.getFirst().getId() != null));
    }

    @Test
    void createsExpenseBudgetWithCalculatedProgress() throws Exception {
        var user = createUser("budget-owner@example.com");
        long food = systemCategoryId("Ăn uống", "EXPENSE");
        when(categories.getUsable(user.getId(), food)).thenReturn(category(food, TxnType.EXPENSE, false));
        when(categories.getByIds(Set.of(food))).thenReturn(Map.of(food, category(food, TxnType.EXPENSE, false)));
        when(transactions.sumExpense(user.getId(), JANUARY, food)).thenReturn(825L);

        mvc.perform(post(BUDGETS).header("Authorization", bearer(user)).contentType(MediaType.APPLICATION_JSON)
                        .content(createBody(food, 1000)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.budget.category.id").value(food))
                .andExpect(jsonPath("$.data.budget.spent").value(825))
                .andExpect(jsonPath("$.data.budget.remaining").value(175))
                .andExpect(jsonPath("$.data.budget.percent").value(82))
                .andExpect(jsonPath("$.data.budget.level").value("NEAR"))
                .andExpect(jsonPath("$.data.alerts[0].level").value("NEAR"))
                .andExpect(jsonPath("$.data.alerts[0].categoryName").value("Danh mục thử"));
        verify(alerts).checkLocked(eq(user.getId()), eq(JANUARY), argThat(locked ->
                locked.size() == 1 && locked.getFirst().getCategoryId() == food));
    }

    @Test
    void creatingCategoryBudgetAlsoChecksTheAlreadyLockedTotal() throws Exception {
        var user = createUser("budget-owner@example.com");
        long food = systemCategoryId("Ăn uống", "EXPENSE");
        long total = insert(user.getId(), null, 2026, 1, 1000);
        Category expense = category(food, TxnType.EXPENSE, false);
        when(categories.getUsable(user.getId(), food)).thenReturn(expense);
        when(categories.getByIds(Set.of(food))).thenReturn(Map.of(food, expense));
        when(transactions.sumExpense(user.getId(), JANUARY, food)).thenReturn(800L);
        when(transactions.sumExpense(user.getId(), JANUARY, null)).thenReturn(1000L);

        mvc.perform(post(BUDGETS).header("Authorization", bearer(user)).contentType(MediaType.APPLICATION_JSON)
                        .content(createBody(food, 1000)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.alerts.length()").value(2))
                .andExpect(jsonPath("$.data.alerts[0].budgetId").value(total))
                .andExpect(jsonPath("$.data.alerts[0].level").value("OVER"))
                .andExpect(jsonPath("$.data.alerts[1].level").value("NEAR"));
    }

    @ParameterizedTest
    @ValueSource(booleans = {true, false})
    void rejectsDuplicateScopeWithBudgetExists(boolean total) throws Exception {
        var user = createUser("budget-owner@example.com");
        Long categoryId = total ? null : systemCategoryId("Ăn uống", "EXPENSE");
        if (categoryId != null) {
            when(categories.getUsable(user.getId(), categoryId)).thenReturn(category(categoryId, TxnType.EXPENSE, false));
        }
        insert(user.getId(), categoryId, 2026, 1, 100);

        mvc.perform(post(BUDGETS).header("Authorization", bearer(user)).contentType(MediaType.APPLICATION_JSON)
                        .content(createBody(categoryId, 500)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("BUDGET_EXISTS"));
    }

    @Test
    void rejectsIncomeCategory() throws Exception {
        var user = createUser("budget-owner@example.com");
        long income = systemCategoryId("Lương", "INCOME");
        when(categories.getUsable(user.getId(), income)).thenReturn(category(income, TxnType.INCOME, false));

        mvc.perform(post(BUDGETS).header("Authorization", bearer(user)).contentType(MediaType.APPLICATION_JSON)
                        .content(createBody(income, 1000)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("CATEGORY_TYPE_MISMATCH"));
    }

    @Test
    void propagatesCategoryHiddenAndDoesNotRevealForeignCategory() throws Exception {
        var user = createUser("budget-owner@example.com");
        var other = createUser("budget-other@example.com");
        long hidden = systemCategoryId("Ăn uống", "EXPENSE");
        jdbc.update("INSERT INTO categories (user_id, name, type, icon) VALUES (?, ?, 'EXPENSE', 'wallet')",
                other.getId(), "Danh mục của người khác");
        long foreign = jdbc.queryForObject("SELECT LAST_INSERT_ID()", Long.class);
        when(categories.getUsable(user.getId(), hidden))
                .thenThrow(AppException.conflict("CATEGORY_HIDDEN", "Danh mục đã ẩn"));
        when(categories.getUsable(user.getId(), foreign)).thenThrow(AppException.notFound());

        mvc.perform(post(BUDGETS).header("Authorization", bearer(user)).contentType(MediaType.APPLICATION_JSON)
                        .content(createBody(hidden, 1000)))
                .andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("CATEGORY_HIDDEN"));
        mvc.perform(post(BUDGETS).header("Authorization", bearer(user)).contentType(MediaType.APPLICATION_JSON)
                        .content(createBody(foreign, 1000)))
                .andExpect(status().isNotFound()).andExpect(jsonPath("$.code").value("NOT_FOUND"));
    }

    @Test
    void listsOnlyOwnMonthWithTotalFirstAndHiddenCategoryDetails() throws Exception {
        var user = createUser("budget-owner@example.com");
        var other = createUser("budget-other@example.com");
        long food = systemCategoryId("Ăn uống", "EXPENSE");
        long categoryBudget = insert(user.getId(), food, 2026, 1, 500);
        long total = insert(user.getId(), null, 2026, 1, 1000);
        insert(user.getId(), null, 2025, 12, 400);
        insert(other.getId(), null, 2026, 1, 100);
        when(categories.getByIds(Set.of(food))).thenReturn(Map.of(food, category(food, TxnType.EXPENSE, true)));
        when(transactions.sumExpense(user.getId(), JANUARY, null)).thenReturn(1250L);

        mvc.perform(get(BUDGETS).param("month", "1").param("year", "2026")
                        .param("userId", other.getId().toString()).header("Authorization", bearer(user)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.length()").value(2))
                .andExpect(jsonPath("$.data[0].id").value(total))
                .andExpect(jsonPath("$.data[0].remaining").value(-250))
                .andExpect(jsonPath("$.data[0].percent").value(125))
                .andExpect(jsonPath("$.data[0].level").value("OVER"))
                .andExpect(jsonPath("$.data[1].id").value(categoryBudget))
                .andExpect(jsonPath("$.data[1].category.id").value(food));
    }

    @Test
    void updatesLimitOfExistingBudgetEvenIfCategoryIsNowHidden() throws Exception {
        var user = createUser("budget-owner@example.com");
        long food = systemCategoryId("Ăn uống", "EXPENSE");
        long budget = insert(user.getId(), food, 2026, 1, 500);
        when(categories.getByIds(Set.of(food))).thenReturn(Map.of(food, category(food, TxnType.EXPENSE, true)));
        when(transactions.sumExpense(user.getId(), JANUARY, food)).thenReturn(900L);

        mvc.perform(put(ITEM, budget).header("Authorization", bearer(user)).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"limitAmount\":900}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.budget.limitAmount").value(900))
                .andExpect(jsonPath("$.data.budget.category.id").value(food))
                .andExpect(jsonPath("$.data.budget.level").value("OVER"))
                .andExpect(jsonPath("$.data.alerts[0].level").value("OVER"));
        verify(alerts).check(user.getId(), Set.of(new BudgetKey(2026, 1, food)));
    }

    @Test
    void deletesOwnBudgetAndReturnsNoContent() throws Exception {
        var user = createUser("budget-owner@example.com");
        long budget = insert(user.getId(), null, 2026, 1, 500);
        String authorization = bearer(user);

        mvc.perform(delete(ITEM, budget).header("Authorization", authorization))
                .andExpect(status().isNoContent()).andExpect(content().string(""));
        mvc.perform(get(BUDGETS).param("month", "1").param("year", "2026").header("Authorization", authorization))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data").isEmpty());
    }

    @Test
    void hidesForeignBudgetsFromUpdateAndDelete() throws Exception {
        var owner = createUser("budget-owner@example.com");
        var other = createUser("budget-other@example.com");
        long budget = insert(owner.getId(), null, 2026, 1, 500);

        mvc.perform(put(ITEM, budget).header("Authorization", bearer(other)).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"limitAmount\":100}"))
                .andExpect(status().isNotFound()).andExpect(jsonPath("$.code").value("NOT_FOUND"));
        mvc.perform(delete(ITEM, budget).header("Authorization", bearer(other)))
                .andExpect(status().isNotFound()).andExpect(jsonPath("$.code").value("NOT_FOUND"));
        mvc.perform(get(BUDGETS).param("month", "1").param("year", "2026").header("Authorization", bearer(owner)))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data[0].limitAmount").value(500));
    }

    @Test
    void copiesPreviousDecemberSkippingExistingHiddenAndForeignBudgets() throws Exception {
        var user = createUser("budget-owner@example.com");
        var other = createUser("budget-other@example.com");
        long food = systemCategoryId("Ăn uống", "EXPENSE");
        long shop = systemCategoryId("Mua sắm", "EXPENSE");
        long hidden = systemCategoryId("Học tập", "EXPENSE");
        long foreign = systemCategoryId("Đi lại", "EXPENSE");
        insert(user.getId(), null, 2025, 12, 1000);
        insert(user.getId(), food, 2025, 12, 300);
        insert(user.getId(), shop, 2025, 12, 200);
        insert(user.getId(), hidden, 2025, 12, 100);
        insert(user.getId(), shop, 2026, 1, 500);
        insert(other.getId(), foreign, 2025, 12, 50);
        when(categories.getByIds(Set.of(food, shop, hidden))).thenReturn(Map.of(
                food, category(food, TxnType.EXPENSE, false), shop, category(shop, TxnType.EXPENSE, false),
                hidden, category(hidden, TxnType.EXPENSE, true)));
        when(categories.getByIds(Set.of(food, shop))).thenReturn(Map.of(
                food, category(food, TxnType.EXPENSE, false), shop, category(shop, TxnType.EXPENSE, false)));
        when(transactions.sumExpense(user.getId(), JANUARY, food)).thenReturn(40L);

        mvc.perform(post(COPY).header("Authorization", bearer(user)).contentType(MediaType.APPLICATION_JSON)
                        .content(JANUARY_BODY))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.budgets.length()").value(2))
                .andExpect(jsonPath("$.data.budgets[0].category").value(nullValue()))
                .andExpect(jsonPath("$.data.budgets[0].limitAmount").value(1000))
                .andExpect(jsonPath("$.data.budgets[0].year").value(2026))
                .andExpect(jsonPath("$.data.budgets[0].month").value(1))
                .andExpect(jsonPath("$.data.budgets[1].category.id").value(food))
                .andExpect(jsonPath("$.data.budgets[1].limitAmount").value(300))
                .andExpect(jsonPath("$.data.budgets[1].spent").value(40))
                .andExpect(jsonPath("$.data.alerts").isEmpty());
        verify(alerts).check(user.getId(), Set.of(new BudgetKey(2026, 1, 0), new BudgetKey(2026, 1, food)));

        mvc.perform(get(BUDGETS).param("month", "1").param("year", "2026").header("Authorization", bearer(user)))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.length()").value(3))
                .andExpect(jsonPath("$.data[1].limitAmount").value(500));
        mvc.perform(post(COPY).header("Authorization", bearer(user)).contentType(MediaType.APPLICATION_JSON)
                        .content(JANUARY_BODY))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.data.budgets").isEmpty());
    }

    @Test
    void copyWithNoPreviousBudgetsReturnsEmptyPayload() throws Exception {
        var user = createUser("budget-owner@example.com");
        mvc.perform(post(COPY).header("Authorization", bearer(user)).contentType(MediaType.APPLICATION_JSON)
                        .content(JANUARY_BODY))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.data.budgets").isEmpty())
                .andExpect(jsonPath("$.data.alerts").isEmpty());
    }

    @ParameterizedTest
    @ValueSource(strings = {"0", "-1", "1.25", "1000000000000", "null"})
    void rejectsInvalidAmountsAcrossCreateAndUpdate(String amount) throws Exception {
        var user = createUser("budget-owner@example.com");
        long budget = insert(user.getId(), null, 2026, 2, 500);
        String authorization = bearer(user);
        mvc.perform(post(BUDGETS).header("Authorization", authorization).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"month\":1,\"year\":2026,\"limitAmount\":" + amount + "}"))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.errors.limitAmount").isString());
        mvc.perform(put(ITEM, budget).header("Authorization", authorization).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"limitAmount\":" + amount + "}"))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.errors.limitAmount").isString());
    }

    @ParameterizedTest
    @CsvSource({"13,2026,month", "0,2026,month", "1.5,2026,month", "1,10000,year", "1,0,year"})
    void rejectsInvalidPeriodsInQueryAndCopy(String month, String year, String field) throws Exception {
        var user = createUser("budget-owner@example.com");
        String authorization = bearer(user);
        mvc.perform(get(BUDGETS).param("month", month).param("year", year).header("Authorization", authorization))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.errors." + field).isString());
        mvc.perform(post(COPY).header("Authorization", authorization).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"month\":" + month + ",\"year\":" + year + "}"))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.errors." + field).isString());
    }

    @Test
    void rejectsMissingMonthAndInvalidCategoryId() throws Exception {
        var user = createUser("budget-owner@example.com");
        String authorization = bearer(user);
        mvc.perform(get(BUDGETS).param("year", "2026").header("Authorization", authorization))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.errors.month").isString());
        mvc.perform(post(BUDGETS).header("Authorization", authorization).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"month\":1,\"year\":2026,\"limitAmount\":50,\"categoryId\":1.5}"))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.errors.categoryId").isString());
    }

    @Test
    void requiresAuthenticationForEveryEndpoint() throws Exception {
        mvc.perform(get(BUDGETS)).andExpect(status().isUnauthorized());
        mvc.perform(post(BUDGETS)).andExpect(status().isUnauthorized());
        mvc.perform(put(ITEM, 10)).andExpect(status().isUnauthorized());
        mvc.perform(delete(ITEM, 10)).andExpect(status().isUnauthorized());
        mvc.perform(post(COPY)).andExpect(status().isUnauthorized());
    }

    @Test
    void mysqlEnforcesUniqueScopesChecksAndForeignKey() {
        var user = createUser("budget-owner@example.com");
        long food = systemCategoryId("Ăn uống", "EXPENSE");
        insert(user.getId(), null, 2026, 1, 500);
        insert(user.getId(), food, 2026, 1, 500);

        assertThrows(DuplicateKeyException.class, () -> insert(user.getId(), null, 2026, 1, 500));
        assertThrows(DuplicateKeyException.class, () -> insert(user.getId(), food, 2026, 1, 500));
        assertCheckViolation(() -> insert(user.getId(), null, 2026, 2, 0));
        assertCheckViolation(() -> insert(user.getId(), null, 2026, 13, 500));
        assertThrows(DataIntegrityViolationException.class, () -> insert(user.getId(), Long.MAX_VALUE, 2026, 2, 500));
    }

    private static void assertCheckViolation(Runnable insert) {
        var error = assertThrows(DataAccessException.class, insert::run);
        var sql = assertInstanceOf(SQLException.class, error.getMostSpecificCause());
        assertEquals(3819, sql.getErrorCode());
    }

    private long insert(long userId, Long categoryId, int year, int month, long limit) {
        jdbc.update("INSERT INTO budgets (user_id, category_id, year, month, limit_amount) VALUES (?, ?, ?, ?, ?)",
                userId, categoryId, year, month, limit);
        return jdbc.queryForObject("SELECT LAST_INSERT_ID()", Long.class);
    }

    private static Category category(long id, TxnType type, boolean hidden) {
        Category category = new Category();
        ReflectionTestUtils.setField(category, "id", id);
        category.setType(type);
        category.setHidden(hidden);
        category.setName("Danh mục thử");
        category.setIcon("wallet");
        return category;
    }

    private static String createBody(Long categoryId, long limitAmount) {
        return "{\"month\":1,\"year\":2026,\"categoryId\":%s,\"limitAmount\":%d}".formatted(categoryId, limitAmount);
    }
}
