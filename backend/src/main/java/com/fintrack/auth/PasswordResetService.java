package com.fintrack.auth;

import com.fintrack.common.exception.AppException;
import com.fintrack.common.security.UserStatus;
import com.fintrack.user.User;
import com.fintrack.user.UserService;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** UC03. */
@Service
public class PasswordResetService {

    private static final Duration LIFETIME = Duration.ofMinutes(30);
    private static final SecureRandom RANDOM = new SecureRandom();

    private final PasswordResetTokenRepository tokenRepository;
    private final UserService userService;
    private final ApplicationEventPublisher events;
    private final Clock clock;

    public PasswordResetService(
            PasswordResetTokenRepository tokenRepository,
            UserService userService,
            ApplicationEventPublisher events,
            Clock clock) {
        this.tokenRepository = tokenRepository;
        this.userService = userService;
        this.events = events;
        this.clock = clock;
    }

    /** Không báo gì khi email không tồn tại, để người lạ không dò được ai đã đăng ký. */
    @Transactional
    public void request(String email) {
        userService.findByEmail(email)
                .filter(user -> user.getStatus() == UserStatus.ACTIVE)
                .ifPresent(this::sendLink);
    }

    private void sendLink(User user) {
        byte[] bytes = new byte[32];
        RANDOM.nextBytes(bytes);
        String token = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);

        // Chỉ link mới nhất dùng được.
        tokenRepository.deleteByUserId(user.getId());
        PasswordResetToken entity = new PasswordResetToken();
        entity.setUserId(user.getId());
        entity.setTokenHash(hash(token));
        entity.setExpiresAt(clock.instant().plus(LIFETIME));
        tokenRepository.save(entity);

        events.publishEvent(new PasswordResetRequested(user.getEmail(), user.getFullName(), token));
    }

    @Transactional
    public void reset(String token, String newPassword) {
        Instant now = clock.instant();
        PasswordResetToken entity = tokenRepository.findForUpdateByTokenHash(hash(token))
                .filter(found -> found.getUsedAt() == null && now.isBefore(found.getExpiresAt()))
                .filter(found -> userService.getById(found.getUserId()).getStatus() == UserStatus.ACTIVE)
                .orElseThrow(() -> AppException.conflict(
                        "RESET_TOKEN_INVALID", "Link đặt lại mật khẩu không hợp lệ, đã hết hạn hoặc đã được dùng"));
        entity.setUsedAt(now);
        userService.changePassword(entity.getUserId(), newPassword);
    }

    /** Token đã ngẫu nhiên 256 bit nên SHA-256 là đủ, không cần BCrypt. */
    static String hash(String token) {
        try {
            MessageDigest sha256 = MessageDigest.getInstance("SHA-256");
            return HexFormat.of().formatHex(sha256.digest(token.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
