package com.fintrack.saving;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SavingGoalRepository extends JpaRepository<SavingGoal, Long> {

    List<SavingGoal> findByUserIdOrderByIdDesc(Long userId);

    /** Lọc theo userId để mục tiêu của người khác trả 404 (BR08). */
    Optional<SavingGoal> findByIdAndUserId(Long id, Long userId);
}
