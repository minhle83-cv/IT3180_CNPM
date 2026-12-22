package com.fintrack.transaction;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.http.MediaType.APPLICATION_JSON;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fintrack.common.event.BudgetAlert;
import com.fintrack.common.event.BudgetKey;
import com.fintrack.common.event.TransactionChangedEvent;
import com.fintrack.support.IntegrationTest;
import jakarta.persistence.EntityManager;
import java.time.YearMonth;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Import;
import org.springframework.context.event.EventListener;
import org.springframework.test.context.event.ApplicationEvents;
import org.springframework.test.context.event.RecordApplicationEvents;

@RecordApplicationEvents
@Import(TransactionControllerTest.BudgetListener.class)
class TransactionControllerTest extends IntegrationTest {
    private static final String URL = "/api/transactions";
    private static final String JAN = "2025-01-15";
    private static final String FEB = "2025-02-15";
    @Autowired private ApplicationEvents events;
    @Autowired private EntityManager entityManager;
    private long userId;
    private String token;
    private long food;
    private long travel;
    private long salary;

    @BeforeEach
    void setUp() {
        var owner = createUser("owner@example.com");
        userId = owner.getId();
        token = bearer(owner);
        food = systemCategoryId("Ăn uống", "EXPENSE");
        travel = systemCategoryId("Đi lại", "EXPENSE");
        salary = systemCategoryId("Lương", "INCOME");
    }

    @Test
    void createsReadsAndDeletesExpenseAndPublishesAfterDatabaseChanges() throws Exception {
        mvc.perform(post(URL).header("Authorization", token).contentType(APPLICATION_JSON)
                        .content(body("EXPENSE", food, JAN)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.transaction.category.name").value("Ăn uống"))
                .andExpect(jsonPath("$.data.transaction.amount").value(150))
                .andExpect(jsonPath("$.data.alerts[0].spent").value(150));
        assertAffected(key(1, food));

        long id = lastId();
        mvc.perform(get(URL + "/{id}", id).header("Authorization", token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.type").value("EXPENSE"))
                .andExpect(jsonPath("$.data.txnDate").value(JAN))
                .andExpect(jsonPath("$.data.note").value("Ghi chú"))
                .andExpect(jsonPath("$.data.userId").doesNotExist());
        mvc.perform(delete(URL + "/{id}", id).header("Authorization", token))
                .andExpect(status().isNoContent());
        var deleted = assertAffected(key(1, food));
        assertThat(deleted.alerts()).extracting(BudgetAlert::spent).containsExactly(0L);
        mvc.perform(get(URL + "/{id}", id).header("Authorization", token)).andExpect(status().isNotFound());
    }

    @Test
    void updatesAffectedExpenseKeysAcrossTypesMonthsAndCategories() throws Exception {
        long id = create("EXPENSE", food);
        update(id, "EXPENSE", travel, FEB);
        var moved = assertAffected(key(1, food), key(2, travel));
        assertThat(moved.alerts()).extracting(BudgetAlert::spent).containsExactlyInAnyOrder(0L, 150L);

        update(id, "EXPENSE", travel, FEB);
        assertAffected(key(2, travel));
        update(id, "INCOME", salary, FEB);
        assertAffected(key(2, travel));
        update(id, "EXPENSE", food, JAN);
        assertAffected(key(1, food));
    }

    @Test
    void incomeOnlyOperationsDoNotPublish() throws Exception {
        long id = create("INCOME", salary);
        mvc.perform(put(URL + "/{id}", id).header("Authorization", token).contentType(APPLICATION_JSON)
                        .content(body("INCOME", salary, FEB)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.transaction.txnDate").value(FEB))
                .andExpect(jsonPath("$.data.alerts").isEmpty());
        mvc.perform(delete(URL + "/{id}", id).header("Authorization", token)).andExpect(status().isNoContent());
        assertThat(events.stream(TransactionChangedEvent.class)).isEmpty();
    }

    @Test
    void rejectsOtherOwnersAndMissingRecords() throws Exception {
        long id = create("EXPENSE", food);
        String other = bearer(createUser("other@example.com"));
        for (long inaccessible : new long[] {id, Long.MAX_VALUE}) {
            mvc.perform(get(URL + "/{id}", inaccessible).header("Authorization", other))
                    .andExpect(status().isNotFound()).andExpect(jsonPath("$.code").value("NOT_FOUND"));
            mvc.perform(put(URL + "/{id}", inaccessible).header("Authorization", other)
                            .contentType(APPLICATION_JSON).content(body("EXPENSE", travel, FEB)))
                    .andExpect(status().isNotFound()).andExpect(jsonPath("$.code").value("NOT_FOUND"));
            mvc.perform(delete(URL + "/{id}", inaccessible).header("Authorization", other))
                    .andExpect(status().isNotFound()).andExpect(jsonPath("$.code").value("NOT_FOUND"));
        }
        assertThat(events.stream(TransactionChangedEvent.class)).hasSize(1);
    }

    @Test
    void rejectsInvalidBodyAndCategory() throws Exception {
        mvc.perform(post(URL).header("Authorization", token).contentType(APPLICATION_JSON)
                        .content(body("EXPENSE", food, "9999-01-01")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.txnDate").exists());
        mvc.perform(post(URL).header("Authorization", token).contentType(APPLICATION_JSON)
                        .content(body("EXPENSE", food, JAN).replace("150", "1000000000000")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.amount").exists());
        mvc.perform(post(URL).header("Authorization", token).contentType(APPLICATION_JSON)
                        .content(body("EXPENSE", salary, JAN)))
                .andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("CATEGORY_TYPE_MISMATCH"));
        long id = create("EXPENSE", food);
        mvc.perform(put(URL + "/{id}", id).header("Authorization", token).contentType(APPLICATION_JSON)
                        .content(body("EXPENSE", salary, JAN)))
                .andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("CATEGORY_TYPE_MISMATCH"));
        long other = createUser("category-owner@example.com").getId();
        jdbc.update("INSERT INTO categories (user_id, name, type, icon) VALUES (?, 'Riêng', 'EXPENSE', 'bus')", other);
        long privateCategory = jdbc.queryForObject("SELECT id FROM categories WHERE user_id = ?", Long.class, other);
        mvc.perform(post(URL).header("Authorization", token).contentType(APPLICATION_JSON)
                        .content(body("EXPENSE", privateCategory, JAN)))
                .andExpect(status().isNotFound()).andExpect(jsonPath("$.code").value("NOT_FOUND"));
        assertThat(events.stream(TransactionChangedEvent.class)).hasSize(1);
    }

    @Test
    void existingHiddenCategoryCanBeKeptButCannotBeSelectedOnAnotherTransaction() throws Exception {
        long id = create("EXPENSE", food);
        long second = create("EXPENSE", travel);
        jdbc.update("UPDATE categories SET is_hidden = TRUE WHERE id = ?", food);
        entityManager.clear();
        update(id, "EXPENSE", food, FEB);
        mvc.perform(get(URL + "/{id}", id).header("Authorization", token))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.category.id").value(food));
        mvc.perform(post(URL).header("Authorization", token).contentType(APPLICATION_JSON)
                        .content(body("EXPENSE", food, JAN)))
                .andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("CATEGORY_HIDDEN"));
        mvc.perform(put(URL + "/{id}", second).header("Authorization", token).contentType(APPLICATION_JSON)
                        .content(body("EXPENSE", food, JAN)))
                .andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("CATEGORY_HIDDEN"));
    }

    private long create(String type, long categoryId) throws Exception {
        mvc.perform(post(URL).header("Authorization", token).contentType(APPLICATION_JSON)
                        .content(body(type, categoryId, JAN)))
                .andExpect(status().isCreated());
        return lastId();
    }

    private long lastId() {
        return jdbc.queryForObject("SELECT MAX(id) FROM transactions WHERE user_id = ?", Long.class, userId);
    }

    private void update(long id, String type, long categoryId, String date) throws Exception {
        mvc.perform(put(URL + "/{id}", id).header("Authorization", token).contentType(APPLICATION_JSON)
                        .content(body(type, categoryId, date)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.transaction.category.id").value(categoryId));
    }

    private TransactionChangedEvent assertAffected(BudgetKey... keys) {
        var published = events.stream(TransactionChangedEvent.class).toList();
        assertThat(published).isNotEmpty();
        var event = published.getLast();
        assertThat(event.userId()).isEqualTo(userId);
        assertThat(event.affected()).containsExactlyInAnyOrder(keys);
        events.clear();
        return event;
    }

    private static BudgetKey key(int month, long categoryId) {
        return new BudgetKey(2025, month, categoryId);
    }

    private static String body(String type, long categoryId, String date) {
        return """
                {"type":"%s","categoryId":%d,"amount":150,"txnDate":"%s","note":"Ghi chú"}
                """.formatted(type, categoryId, date);
    }

    @TestConfiguration
    static class BudgetListener {
        private final TransactionQueryService queries;

        BudgetListener(TransactionQueryService queries) {
            this.queries = queries;
        }

        @EventListener
        void onChange(TransactionChangedEvent event) {
            for (BudgetKey key : event.affected()) {
                long spent = queries.sumExpense(event.userId(), YearMonth.of(key.year(), key.month()), key.categoryId());
                event.alerts().add(new BudgetAlert(1, "NEAR", null, spent, 200, "Cảnh báo thử"));
            }
        }
    }
}
