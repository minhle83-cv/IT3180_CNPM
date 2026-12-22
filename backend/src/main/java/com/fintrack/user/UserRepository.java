package com.fintrack.user;

import com.fintrack.common.security.Role;
import com.fintrack.common.security.UserStatus;
import jakarta.persistence.LockModeType;
import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

public interface UserRepository extends JpaRepository<User, Long> {

    Optional<User> findByEmail(String email);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<User> findForUpdateById(Long id);

    /** escape để % và _ người dùng gõ vào được tìm như ký tự thường. */
    @Query("""
            select u from User u
            where u.status in :statuses
              and (u.fullName like %:#{escape(#q)}% escape :#{escapeCharacter()}
                or u.email like %:#{escape(#q)}% escape :#{escapeCharacter()})""")
    Page<User> search(String q, Collection<UserStatus> statuses, Pageable pageable);

    boolean existsByEmail(String email);

    boolean existsByRole(Role role);

    long countByStatusNot(UserStatus status);

    long countByStatus(UserStatus status);

    /** created_at lưu theo UTC, cộng 7 giờ để chia ngày theo giờ Việt Nam. */
    @Query(value = """
            select date_format(created_at + interval 7 hour, :format) as period, count(*) as total
            from users
            where created_at >= :start and created_at < :end
            group by period""", nativeQuery = true)
    List<CreatedCount> countCreated(Instant start, Instant end, String format);

    interface CreatedCount {
        String getPeriod();

        long getTotal();
    }
}
