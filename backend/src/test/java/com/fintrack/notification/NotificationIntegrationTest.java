package com.fintrack.notification;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fintrack.support.IntegrationTest;
import java.time.Instant;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.beans.factory.annotation.Autowired;

class NotificationIntegrationTest extends IntegrationTest {

    private static final String NOTIFICATIONS = "/api/notifications";
    private static final String UNREAD_COUNT = NOTIFICATIONS + "/unread-count";
    private static final String READ_ONE = NOTIFICATIONS + "/{id}/read";
    private static final String READ_ALL = NOTIFICATIONS + "/read-all";
    private static final Instant CREATED_AT = Instant.parse("2026-01-10T01:00:00Z");

    @Autowired private NotificationRepository repository;
    @Autowired private NotificationService service;

    @Test
    void listsOnlyOwnNotificationsWithNewestFirstAndStablePagination() throws Exception {
        var user = createUser("notification-owner@example.com");
        var other = createUser("notification-other@example.com");
        long older = insert(user.getId(), true, CREATED_AT);
        long newer = insert(user.getId(), false, CREATED_AT.plusSeconds(60));
        long newest = insert(user.getId(), false, CREATED_AT.plusSeconds(60));
        insert(other.getId(), false, CREATED_AT.plusSeconds(120));
        String authorization = bearer(user);

        mvc.perform(get(NOTIFICATIONS).header("Authorization", authorization))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.page").value(0))
                .andExpect(jsonPath("$.data.size").value(20))
                .andExpect(jsonPath("$.data.totalItems").value(3))
                .andExpect(jsonPath("$.data.items.length()").value(3))
                .andExpect(jsonPath("$.data.items[0].id").value(newest))
                .andExpect(jsonPath("$.data.items[1].id").value(newer))
                .andExpect(jsonPath("$.data.items[2].id").value(older))
                .andExpect(jsonPath("$.data.items[2].read").value(true))
                .andExpect(jsonPath("$.data.items[2].createdAt").value(CREATED_AT.toString()));

        mvc.perform(get(NOTIFICATIONS).param("page", "1").param("size", "1")
                        .header("Authorization", authorization))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.page").value(1))
                .andExpect(jsonPath("$.data.totalPages").value(3))
                .andExpect(jsonPath("$.data.items.length()").value(1))
                .andExpect(jsonPath("$.data.items[0].id").value(newer));
    }

    @Test
    void filtersUnreadAndCountsOnlyOwnUnreadNotifications() throws Exception {
        var user = createUser("notification-owner@example.com");
        var other = createUser("notification-other@example.com");
        long unread = insert(user.getId(), false, CREATED_AT);
        insert(user.getId(), true, CREATED_AT.plusSeconds(60));
        insert(other.getId(), false, CREATED_AT);
        String authorization = bearer(user);

        mvc.perform(get(NOTIFICATIONS).param("unreadOnly", "true").header("Authorization", authorization))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalItems").value(1))
                .andExpect(jsonPath("$.data.items[0].id").value(unread))
                .andExpect(jsonPath("$.data.items[0].read").value(false));
        mvc.perform(get(UNREAD_COUNT).header("Authorization", authorization))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.count").value(1));
    }

    @Test
    void createsAnUnreadNotificationWithTheGivenTypeAndMessage() throws Exception {
        var user = createUser("notification-owner@example.com");

        service.create(user.getId(), NotificationType.GOAL_COMPLETED, "Đã hoàn thành mục tiêu");

        mvc.perform(get(NOTIFICATIONS).param("unreadOnly", "true").header("Authorization", bearer(user)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalItems").value(1))
                .andExpect(jsonPath("$.data.items[0].type").value("GOAL_COMPLETED"))
                .andExpect(jsonPath("$.data.items[0].message").value("Đã hoàn thành mục tiêu"))
                .andExpect(jsonPath("$.data.items[0].createdAt").isString());
    }

    @Test
    void marksOneAsReadAndAllowsRetry() throws Exception {
        var user = createUser("notification-owner@example.com");
        long id = insert(user.getId(), false, CREATED_AT);
        String authorization = bearer(user);

        mvc.perform(patch(READ_ONE, id).header("Authorization", authorization))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.id").value(id))
                .andExpect(jsonPath("$.data.read").value(true));
        mvc.perform(patch(READ_ONE, id).header("Authorization", authorization))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.read").value(true));
        mvc.perform(get(UNREAD_COUNT).header("Authorization", authorization))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.count").value(0));
    }

    @Test
    void returnsNotFoundForAnotherUsersNotificationAndMissingId() throws Exception {
        var owner = createUser("notification-owner@example.com");
        var other = createUser("notification-other@example.com");
        long id = insert(owner.getId(), false, CREATED_AT);
        String authorization = bearer(other);

        mvc.perform(patch(READ_ONE, id).header("Authorization", authorization))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("NOT_FOUND"));
        mvc.perform(patch(READ_ONE, Long.MAX_VALUE).header("Authorization", authorization))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("NOT_FOUND"));
        mvc.perform(get(UNREAD_COUNT).header("Authorization", bearer(owner)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.count").value(1));
    }

    @Test
    void marksOnlyOwnUnreadNotificationsAndReportsActualUpdates() throws Exception {
        var user = createUser("notification-owner@example.com");
        var other = createUser("notification-other@example.com");
        insert(user.getId(), false, CREATED_AT);
        insert(user.getId(), false, CREATED_AT);
        insert(user.getId(), true, CREATED_AT);
        insert(other.getId(), false, CREATED_AT);
        String authorization = bearer(user);

        mvc.perform(patch(READ_ALL).header("Authorization", authorization))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.updated").value(2));
        mvc.perform(patch(READ_ALL).header("Authorization", authorization))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.updated").value(0));
        mvc.perform(get(UNREAD_COUNT).header("Authorization", authorization))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.count").value(0));
        mvc.perform(get(UNREAD_COUNT).header("Authorization", bearer(other)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.count").value(1));
    }

    @ParameterizedTest
    @CsvSource({"page, -1", "size, 0", "size, 101", "unreadOnly, invalid"})
    void rejectsInvalidListParameters(String parameter, String value) throws Exception {
        var user = createUser("notification-owner@example.com");

        mvc.perform(get(NOTIFICATIONS).param(parameter, value).header("Authorization", bearer(user)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.errors." + parameter).isString());
    }

    @Test
    void rejectsMalformedNotificationId() throws Exception {
        var user = createUser("notification-owner@example.com");

        mvc.perform(patch(READ_ONE, "invalid").header("Authorization", bearer(user)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.errors.id").isString());
    }

    @Test
    void requiresAuthenticationOnAllNotificationEndpoints() throws Exception {
        mvc.perform(get(NOTIFICATIONS)).andExpect(status().isUnauthorized());
        mvc.perform(get(UNREAD_COUNT)).andExpect(status().isUnauthorized());
        mvc.perform(patch(READ_ONE, 1)).andExpect(status().isUnauthorized());
        mvc.perform(patch(READ_ALL)).andExpect(status().isUnauthorized());
    }

    private long insert(long userId, boolean read, Instant createdAt) {
        Notification notification = new Notification();
        notification.setUserId(userId);
        notification.setType(NotificationType.BUDGET_NEAR);
        notification.setMessage("Chi tiêu gần vượt ngân sách");
        notification.setRead(read);
        notification.setCreatedAt(createdAt);
        return repository.saveAndFlush(notification).getId();
    }
}
