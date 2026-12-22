package com.fintrack.budget;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.fintrack.common.security.JwtService;
import com.fintrack.common.security.Role;
import com.fintrack.transaction.TransactionQueryService;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.UUID;
import java.util.concurrent.TimeUnit;
import java.util.stream.Stream;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT, properties = "server.address=127.0.0.1")
@ActiveProfiles("test")
class BudgetHttpSmokeTest {

    private static final String BUDGETS = "/api/budgets";
    private static final String CREATE = "{\"month\":1,\"year\":2026,\"limitAmount\":1000}";
    private static final String COPY = "{\"month\":2,\"year\":2026}";

    @LocalServerPort private int port;
    @Autowired private JdbcTemplate jdbc;
    @Autowired private JwtService jwt;
    @Autowired private ObjectMapper json;
    @MockitoBean private TransactionQueryService transactions;

    private String email;
    private long userId;
    private String token;

    @BeforeEach
    void createFixture() {
        assertEquals("fintrack_test", jdbc.queryForObject("SELECT DATABASE()", String.class));
        email = UUID.randomUUID() + "@budget-smoke.invalid";
        jdbc.update("INSERT INTO users (email, password_hash, full_name) VALUES (?, ?, ?)",
                email, "disabled-fixture", "Người dùng thử");
        userId = jdbc.queryForObject("SELECT id FROM users WHERE email = ?", Long.class, email);
        token = jwt.issue(userId, Role.USER, 0);
    }

    @AfterEach
    void removeFixture() {
        if (email == null) {
            return;
        }
        jdbc.update("DELETE FROM budgets WHERE user_id = (SELECT id FROM users WHERE email = ?)", email);
        jdbc.update("DELETE FROM users WHERE email = ?", email);
        assertEquals(0, jdbc.queryForObject("SELECT COUNT(*) FROM users WHERE email = ?", Integer.class, email));
        assertEquals(0, jdbc.queryForObject("SELECT COUNT(*) FROM budgets WHERE user_id = ?", Integer.class, userId));
    }

    @Test
    void exercisesAllFiveEndpointsOverHttp() throws Exception {
        try (HttpClient http = HttpClient.newHttpClient()) {
            var created = request(http, "POST", BUDGETS, CREATE);
            assertEquals(201, created.statusCode());
            long id = body(created).at("/data/budget/id").longValue();
            assertTrue(id > 0);

            var listed = request(http, "GET", BUDGETS + "?month=1&year=2026", null);
            assertEquals(200, listed.statusCode());
            assertEquals(id, body(listed).at("/data/0/id").longValue());

            var updated = request(http, "PUT", BUDGETS + "/" + id, "{\"limitAmount\":1200}");
            assertEquals(200, updated.statusCode());
            assertEquals(1200L, body(updated).at("/data/budget/limitAmount").longValue());

            var copied = request(http, "POST", BUDGETS + "/copy", COPY);
            assertEquals(201, copied.statusCode());
            assertEquals(1, body(copied).at("/data/budgets").size());
            assertEquals(1200L, body(copied).at("/data/budgets/0/limitAmount").longValue());

            var deleted = request(http, "DELETE", BUDGETS + "/" + id, null);
            assertEquals(204, deleted.statusCode());
            assertEquals("", deleted.body());
            var empty = request(http, "GET", BUDGETS + "?month=1&year=2026", null);
            assertEquals(200, empty.statusCode());
            assertEquals(0, body(empty).at("/data").size());
        }
    }

    @Test
    void concurrentCreatesAndCopiesCannotDuplicateTotalBudget() throws Exception {
        try (HttpClient http = HttpClient.newHttpClient()) {
            var createFirst = http.sendAsync(httpRequest("POST", BUDGETS, CREATE), HttpResponse.BodyHandlers.ofString());
            var createSecond = http.sendAsync(httpRequest("POST", BUDGETS, CREATE), HttpResponse.BodyHandlers.ofString());
            var first = createFirst.get(12, TimeUnit.SECONDS);
            var second = createSecond.get(12, TimeUnit.SECONDS);
            assertEquals(201, Math.min(first.statusCode(), second.statusCode()));
            assertEquals(409, Math.max(first.statusCode(), second.statusCode()));
            assertEquals("BUDGET_EXISTS", body(first.statusCode() == 409 ? first : second).at("/code").asString());

            var copyFirst = http.sendAsync(httpRequest("POST", BUDGETS + "/copy", COPY), HttpResponse.BodyHandlers.ofString());
            var copySecond = http.sendAsync(httpRequest("POST", BUDGETS + "/copy", COPY), HttpResponse.BodyHandlers.ofString());
            var copies = Stream.of(copyFirst.get(12, TimeUnit.SECONDS), copySecond.get(12, TimeUnit.SECONDS)).toList();
            for (var result : copies) {
                assertEquals(201, result.statusCode());
            }
            assertEquals(1, copies.stream().mapToInt(result -> body(result).at("/data/budgets").size()).sum());
            assertEquals(2, jdbc.queryForObject(
                    "SELECT COUNT(*) FROM budgets WHERE user_id = ? AND category_id IS NULL", Integer.class, userId));
        }
    }

    private HttpResponse<String> request(HttpClient client, String method, String path, String payload) throws Exception {
        return client.send(httpRequest(method, path, payload), HttpResponse.BodyHandlers.ofString());
    }

    private HttpRequest httpRequest(String method, String path, String payload) {
        var body = payload == null ? HttpRequest.BodyPublishers.noBody() : HttpRequest.BodyPublishers.ofString(payload);
        return HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + port + path))
                .header("Authorization", "Bearer " + token)
                .header("Content-Type", "application/json")
                .timeout(Duration.ofSeconds(10))
                .method(method, body)
                .build();
    }

    private JsonNode body(HttpResponse<String> response) {
        return json.readTree(response.body());
    }
}
