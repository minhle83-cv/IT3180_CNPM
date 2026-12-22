package com.fintrack.saving;

import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

public interface SavingGoalRepository extends JpaRepository<SavingGoal, Long> {

    List<SavingGoal> findByUserIdOrderByIdDesc(Long userId);

    /** Lọc theo userId để mục tiêu của người khác trả 404 (BR08). */
    Optional<SavingGoal> findByIdAndUserId(Long id, Long userId);

    /** SELECT ... FOR UPDATE: các lần nạp, sửa đồng thời trên cùng mục tiêu phải chờ nhau. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT g FROM SavingGoal g WHERE g.id = :id AND g.userId = :userId")
    Optional<SavingGoal> findForUpdate(Long id, Long userId);
}
