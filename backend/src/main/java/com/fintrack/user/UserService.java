package com.fintrack.user;

import com.fintrack.common.dto.GroupBy;
import com.fintrack.common.dto.Period;
import com.fintrack.common.dto.PeriodCount;
import com.fintrack.common.exception.AppException;
import com.fintrack.common.security.AuthUser;
import com.fintrack.common.security.AuthUserLoader;
import com.fintrack.common.security.Role;
import com.fintrack.common.security.UserStatus;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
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

    private static final int MAX_FAILED_LOGINS = 5;
    private static final Duration LOGIN_LOCK_DURATION = Duration.ofMinutes(15);

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final Clock clock;

    public UserService(UserRepository userRepository, PasswordEncoder passwordEncoder, Clock clock) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.clock = clock;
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

    /** Đếm một lần sai mật khẩu, lần thứ 5 liên tiếp thì khóa đăng nhập 15 phút (BR11). */
    @Transactional
    public void recordFailedLogin(long userId) {
        // Khóa dòng để các lần thử đồng thời không ghi đè bộ đếm của nhau.
        User user = userRepository.findForUpdateById(userId).orElseThrow(AppException::notFound);
        Instant now = clock.instant();
        if (user.isLoginLockedAt(now)) {
            return;
        }
        int count = user.getFailedLoginCount() + 1;
        if (count >= MAX_FAILED_LOGINS) {
            user.setLockedUntil(now.plus(LOGIN_LOCK_DURATION));
            count = 0;
        }
        user.setFailedLoginCount(count);
    }

    @Transactional
    public void resetFailedLogin(long userId) {
        User user = getById(userId);
        user.setFailedLoginCount(0);
        user.setLockedUntil(null);
    }

    @Transactional
    public User updateProfile(long userId, String fullName, int alertThreshold) {
        User user = getById(userId);
        user.setFullName(fullName.strip());
        user.setAlertThreshold(alertThreshold);
        return user;
    }

    /** Người dùng tự đổi mật khẩu, phải nhập đúng mật khẩu hiện tại. */
    @Transactional
    public User changeOwnPassword(long userId, String currentPassword, String newPassword) {
        if (!passwordEncoder.matches(currentPassword, getById(userId).getPasswordHash())) {
            throw AppException.conflict("WRONG_PASSWORD", "Mật khẩu hiện tại chưa đúng");
        }
        return changePassword(userId, newPassword);
    }

    /** Đặt mật khẩu mới và tăng token_version để mọi token cũ mất hiệu lực. */
    @Transactional
    public User changePassword(long userId, String rawPassword) {
        User user = getById(userId);
        user.setPasswordHash(passwordEncoder.encode(rawPassword));
        user.setTokenVersion(user.getTokenVersion() + 1);
        user.setFailedLoginCount(0);
        user.setLockedUntil(null);
        return user;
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
