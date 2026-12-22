package com.fintrack.user;

import com.fintrack.common.dto.GroupBy;
import com.fintrack.common.dto.Period;
import com.fintrack.common.dto.PeriodCount;
import com.fintrack.common.exception.AppException;
import com.fintrack.common.security.AuthUser;
import com.fintrack.common.security.AuthUserLoader;
import com.fintrack.common.security.Role;
import com.fintrack.common.security.UserStatus;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class UserService implements AuthUserLoader {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public UserService(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<AuthUser> loadById(long userId) {
        return userRepository.findById(userId)
                .map(user -> new AuthUser(user.getId(), user.getRole(), user.getStatus(), user.getTokenVersion()));
    }

    @Transactional(readOnly = true)
    public User getById(long userId) {
        return userRepository.findById(userId).orElseThrow(AppException::notFound);
    }

    /** Ngưỡng "gần vượt" của người dùng, tính theo phần trăm (BR07). */
    @Transactional(readOnly = true)
    public int getAlertThreshold(long userId) {
        return getById(userId).getAlertThreshold();
    }

    @Transactional(readOnly = true)
    public Optional<User> findByEmail(String email) {
        return userRepository.findByEmail(normalizeEmail(email));
    }

    /** Báo 409 EMAIL_EXISTS nếu email đã có (BR01). */
    @Transactional
    public User create(String email, String rawPassword, String fullName) {
        return create(email, rawPassword, fullName, Role.USER);
    }

    /** Trả về false nếu hệ thống đã có quản trị viên. */
    @Transactional
    boolean createFirstAdmin(String email, String rawPassword) {
        if (userRepository.existsByRole(Role.ADMIN)) {
            return false;
        }
        create(email, rawPassword, "Quản trị viên", Role.ADMIN);
        return true;
    }

    private User create(String email, String rawPassword, String fullName, Role role) {
        String normalized = normalizeEmail(email);
        if (userRepository.existsByEmail(normalized)) {
            throw AppException.conflict("EMAIL_EXISTS", "Email này đã được đăng ký");
        }
        User user = new User();
        user.setEmail(normalized);
        user.setPasswordHash(passwordEncoder.encode(rawPassword));
        user.setFullName(fullName.strip());
        user.setRole(role);
        return userRepository.save(user);
    }

    private static String normalizeEmail(String email) {
        return email.strip().toLowerCase(Locale.ROOT);
    }

    /** Tăng bộ đếm trong transaction riêng, lần thứ 5 thì khóa 15 phút (BR11). */
    public void recordFailedLogin(long userId) {
        throw new UnsupportedOperationException("Chưa viết: Công phụ trách");
    }

    public void resetFailedLogin(long userId) {
        throw new UnsupportedOperationException("Chưa viết: Công phụ trách");
    }

    /** Tăng token_version để mọi token cũ mất hiệu lực. */
    public User changePassword(long userId, String rawPassword) {
        throw new UnsupportedOperationException("Chưa viết: Công phụ trách");
    }

    public Page<User> search(String q, UserStatus status, Pageable pageable) {
        throw new UnsupportedOperationException("Chưa viết: Công phụ trách");
    }

    public User changeStatus(long userId, UserStatus status) {
        throw new UnsupportedOperationException("Chưa viết: Công phụ trách");
    }

    /** Không tính tài khoản DELETED. */
    public long countAll() {
        throw new UnsupportedOperationException("Chưa viết: Công phụ trách");
    }

    public long countActive() {
        throw new UnsupportedOperationException("Chưa viết: Công phụ trách");
    }

    public List<PeriodCount> countCreatedByPeriod(Period period, GroupBy groupBy) {
        throw new UnsupportedOperationException("Chưa viết: Công phụ trách");
    }
}
