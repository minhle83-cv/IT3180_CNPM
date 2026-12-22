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
import java.util.EnumSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;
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

    /** Tìm theo họ tên hoặc email. status = null là mọi tài khoản chưa xóa. */
    @Transactional(readOnly = true)
    public Page<User> search(String q, UserStatus status, Pageable pageable) {
        Set<UserStatus> statuses = status == null ? EnumSet.complementOf(EnumSet.of(UserStatus.DELETED)) : Set.of(status);
        return userRepository.search(q.strip(), statuses, pageable);
    }

    /** Khóa, mở khóa hoặc xóa mềm (UC12). Filter đọc status ở mỗi request nên có hiệu lực ngay. */
    @Transactional
    public User changeStatus(long userId, UserStatus status) {
        // Khóa dòng để lệnh mở khóa chạy cùng lúc không làm sống lại tài khoản vừa xóa.
        User user = userRepository.findForUpdateById(userId).orElseThrow(AppException::notFound);
        if (user.getRole() == Role.ADMIN) {
            throw AppException.conflict("CANNOT_MODIFY_ADMIN", "Không thể khóa hoặc xóa quản trị viên");
        }
        if (user.getStatus() == UserStatus.DELETED && status != UserStatus.DELETED) {
            throw AppException.conflict("USER_DELETED", "Tài khoản đã bị xóa");
        }
        user.setStatus(status);
        return user;
    }

    /** Không tính tài khoản DELETED. */
    @Transactional(readOnly = true)
    public long countAll() {
        return userRepository.countByStatusNot(UserStatus.DELETED);
    }

    @Transactional(readOnly = true)
    public long countActive() {
        return userRepository.countByStatus(UserStatus.ACTIVE);
    }

    /**
     * Số tài khoản đăng ký theo từng kỳ, tính cả tài khoản sau đó bị xóa để số liệu cũ không đổi.
     * Kỳ không có ai đăng ký vẫn trả về với giá trị 0.
     */
    @Transactional(readOnly = true)
    public List<PeriodCount> countCreatedByPeriod(Period period, GroupBy groupBy) {
        Instant start = period.from().atStartOfDay(clock.getZone()).toInstant();
        Instant end = period.to().plusDays(1).atStartOfDay(clock.getZone()).toInstant();
        boolean byDay = groupBy == GroupBy.DAY;
        Map<String, Long> counts = userRepository.countCreated(start, end, byDay ? "%Y-%m-%d" : "%Y-%m").stream()
                .collect(Collectors.toMap(UserRepository.CreatedCount::getPeriod, UserRepository.CreatedCount::getTotal));
        // LocalDate in ra yyyy-MM-dd, 7 ký tự đầu là yyyy-MM.
        return period.from().datesUntil(period.to().plusDays(1))
                .map(date -> byDay ? date.toString() : date.toString().substring(0, 7))
                .distinct()
                .map(label -> new PeriodCount(label, counts.getOrDefault(label, 0L)))
                .toList();
    }
}
