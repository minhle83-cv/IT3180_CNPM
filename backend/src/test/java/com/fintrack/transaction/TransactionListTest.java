package com.fintrack.transaction;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.contains;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fintrack.support.IntegrationTest;
import com.fintrack.user.User;
import java.time.LocalDate;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class TransactionListTest extends IntegrationTest {
    private static final String URL = "/api/transactions";
    private User owner;
    private User other;
    private String token;
    private long food;
    private long travel;
    private long salary;

    @BeforeEach
    void setUp() {
        owner = createUser("owner@example.com");
        other = createUser("other@example.com");
        token = bearer(owner);
        food = systemCategoryId("Ăn uống", "EXPENSE");
        travel = systemCategoryId("Đi lại", "EXPENSE");
        salary = systemCategoryId("Lương", "INCOME");
    }

    @Test
    void pagesUseDateThenIdDescendingAndKeepTotalsAcrossAllMatches() throws Exception {
        insertTransaction(owner, food, "EXPENSE", 120, "2025-02-01", "Đầu tháng");
        insertTransaction(owner, salary, "INCOME", 900, "2025-02-18", "Lương");
        insertTransaction(owner, travel, "EXPENSE", 80, "2025-02-18", "Xe buýt");
        insertTransaction(owner, travel, "EXPENSE", 100, "2025-03-01", "Ngoài kỳ");
        insertTransaction(other, food, "EXPENSE", 700, "2025-02-18", "Khác người dùng");

        mvc.perform(get(URL).header("Authorization", token).param("month", "2").param("year", "2025")
                        .param("size", "2"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.items[*].note", contains("Xe buýt", "Lương")))
                .andExpect(jsonPath("$.data.page").value(0))
                .andExpect(jsonPath("$.data.size").value(2))
                .andExpect(jsonPath("$.data.totalItems").value(3))
                .andExpect(jsonPath("$.data.totalPages").value(2))
                .andExpect(jsonPath("$.data.totalIncome").value(900))
                .andExpect(jsonPath("$.data.totalExpense").value(200));

        mvc.perform(get(URL).header("Authorization", token).param("month", "2").param("year", "2025")
                        .param("size", "2").param("page", "1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.items[*].note", contains("Đầu tháng")))
                .andExpect(jsonPath("$.data.page").value(1))
                .andExpect(jsonPath("$.data.totalIncome").value(900))
                .andExpect(jsonPath("$.data.totalExpense").value(200));

        mvc.perform(get(URL).header("Authorization", token).param("month", "2").param("year", "2025")
                        .param("size", "2").param("page", "2000000000"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.items").isEmpty())
                .andExpect(jsonPath("$.data.totalItems").value(3))
                .andExpect(jsonPath("$.data.totalPages").value(2))
                .andExpect(jsonPath("$.data.totalExpense").value(200));
    }

    @Test
    void combinesInclusiveDatesTypeCategoryAndAccentInsensitiveNoteSearch() throws Exception {
        jdbc.update("INSERT INTO categories (user_id, name, type, icon, is_hidden)"
                + " VALUES (?, 'Cà phê riêng', 'EXPENSE', 'coffee', TRUE)", owner.getId());
        long personal = jdbc.queryForObject("SELECT id FROM categories WHERE user_id = ?", Long.class, owner.getId());
        insertTransaction(owner, personal, "EXPENSE", 25, "2024-02-01", "Cà phê sáng");
        insertTransaction(owner, personal, "EXPENSE", 50, "2024-02-29", "CÀ PHÊ tối");
        insertTransaction(owner, personal, "EXPENSE", 100, "2024-03-01", "Cà phê ngoài kỳ");
        insertTransaction(owner, food, "EXPENSE", 200, "2024-02-01", "Cà phê khác danh mục");
        insertTransaction(owner, salary, "INCOME", 300, "2024-02-01", "Cà phê khác loại");
        insertTransaction(owner, personal, "EXPENSE", 75, "2024-02-01", null);
        insertTransaction(other, food, "EXPENSE", 400, "2024-02-01", "Cà phê của người khác");

        mvc.perform(get(URL).header("Authorization", token)
                        .param("from", "2024-02-01").param("to", "2024-02-29").param("type", "EXPENSE")
                        .param("categoryId", String.valueOf(personal)).param("q", " ca phe "))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.items[*].note", contains("CÀ PHÊ tối", "Cà phê sáng")))
                .andExpect(jsonPath("$.data.items[0].category.name").value("Cà phê riêng"))
                .andExpect(jsonPath("$.data.totalIncome").value(0))
                .andExpect(jsonPath("$.data.totalExpense").value(75));

        mvc.perform(get(URL).header("Authorization", bearer(other)).param("categoryId", String.valueOf(personal)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.items").isEmpty())
                .andExpect(jsonPath("$.data.totalItems").value(0))
                .andExpect(jsonPath("$.data.totalPages").value(0))
                .andExpect(jsonPath("$.data.totalIncome").value(0))
                .andExpect(jsonPath("$.data.totalExpense").value(0));
    }

    @Test
    void treatsPercentUnderscoreAndEscapeCharacterAsLiteralText() throws Exception {
        insertTransaction(owner, food, "EXPENSE", 70, "2025-02-18", "Mã A_50%!");
        insertTransaction(owner, food, "EXPENSE", 90, "2025-02-19", "Mã AX500!");
        mvc.perform(get(URL).header("Authorization", token).param("q", "A_50%!"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.items[*].note", contains("Mã A_50%!")))
                .andExpect(jsonPath("$.data.totalExpense").value(70));
    }

    @Test
    void defaultsToAllDatesAndSupportsOneSidedDateAndYearFilters() throws Exception {
        insertTransaction(owner, food, "EXPENSE", 15, "2024-12-31", null);
        insertTransaction(owner, food, "EXPENSE", 20, "2025-01-01", null);
        insertTransaction(other, food, "EXPENSE", 40, "2025-01-02", null);

        mvc.perform(get(URL).header("Authorization", token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.size").value(20))
                .andExpect(jsonPath("$.data.items[*].txnDate", contains("2025-01-01", "2024-12-31")))
                .andExpect(jsonPath("$.data.totalExpense").value(35));
        mvc.perform(get(URL).header("Authorization", token).param("from", "2025-01-01"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.totalExpense").value(20));
        mvc.perform(get(URL).header("Authorization", token).param("to", "2024-12-31"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.totalExpense").value(15));
        mvc.perform(get(URL).header("Authorization", token).param("year", "2025"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.totalExpense").value(20));
    }

    @Test
    void rejectsInvalidFiltersAndPagination() throws Exception {
        String[] invalid = {
            "?month=13", "?month=0", "?month=2&from=2025-02-01", "?month=2&to=2025-02-28",
            "?from=2025-02-02&to=2025-02-01", "?from=bad", "?type=bad", "?page=-1",
            "?size=0", "?size=101", "?year=0", "?categoryId=0"
        };
        for (String query : invalid) {
            mvc.perform(get(URL + query).header("Authorization", token))
                    .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("VALIDATION_ERROR"));
        }
        mvc.perform(get(URL)).andExpect(status().isUnauthorized());
    }

    @Test
    void resolvesMonthWithoutYearUsingTheSuppliedCurrentYear() {
        var filter = new TransactionFilter(2, null, null, null, null, null, null);
        assertThat(filter.resolveDates(2024)).isEqualTo(new TransactionFilter.DateRange(
                LocalDate.of(2024, 2, 1), LocalDate.of(2024, 2, 29)));
    }
}
