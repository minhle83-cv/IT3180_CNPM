package com.fintrack.user;

import com.fintrack.common.security.Role;
import com.fintrack.common.security.UserStatus;
import jakarta.persistence.LockModeType;
import java.util.Collection;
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
}
