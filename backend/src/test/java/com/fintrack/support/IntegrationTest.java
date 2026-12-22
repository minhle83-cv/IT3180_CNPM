package com.fintrack.support;

import com.fintrack.common.security.JwtService;
import com.fintrack.common.security.Role;
import com.fintrack.user.User;
import com.fintrack.user.UserRepository;
import java.util.TimeZone;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

/**
 * Lớp cha của mọi test tích hợp: chạy với MySQL fintrack_test và tự rollback sau mỗi test.
 *
 * <pre>mvc.perform(get("/api/categories").header("Authorization", bearer(user)))</pre>
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
public abstract class IntegrationTest {

    static {
        TimeZone.setDefault(TimeZone.getTimeZone("Asia/Ho_Chi_Minh"));
    }

    @Autowired protected MockMvc mvc;
    @Autowired protected JdbcTemplate jdbc;
    @Autowired private UserRepository userRepository;
    @Autowired private JwtService jwtService;

    protected User createUser(String email) {
        return createUser(email, Role.USER);
    }

    protected User createUser(String email, Role role) {
        User user = new User();
        user.setEmail(email);
        user.setPasswordHash("khong-dang-nhap-duoc");
        user.setFullName("Người dùng thử");
        user.setRole(role);
        return userRepository.saveAndFlush(user);
    }

    protected String bearer(User user) {
        return "Bearer " + jwtService.issue(user.getId(), user.getRole(), user.getTokenVersion());
    }

    /** Id của danh mục hệ thống, vd. systemCategoryId("Ăn uống", "EXPENSE"). */
    protected long systemCategoryId(String name, String type) {
        return jdbc.queryForObject(
                "SELECT id FROM categories WHERE user_id IS NULL AND name = ? AND type = ?", Long.class, name, type);
    }

    /** Chèn thẳng một giao dịch, không qua API. date dạng yyyy-MM-dd. */
    protected void insertTransaction(User user, long categoryId, String type, long amount, String date, String note) {
        jdbc.update(
                "INSERT INTO transactions (user_id, category_id, type, amount, txn_date, note) VALUES (?, ?, ?, ?, ?, ?)",
                user.getId(), categoryId, type, amount, date, note);
    }
}
