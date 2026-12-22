package com.fintrack.notification;

import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

public interface NotificationRepository extends JpaRepository<Notification, Long> {

    Page<Notification> findByUserId(long userId, Pageable pageable);

    Page<Notification> findByUserIdAndReadFalse(long userId, Pageable pageable);

    long countByUserIdAndReadFalse(long userId);

    Optional<Notification> findByIdAndUserId(long id, long userId);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("update Notification n set n.read = true where n.userId = :userId and n.read = false")
    int markAllRead(long userId);
}
