package com.fintrack.saving;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SavingDepositRepository extends JpaRepository<SavingDeposit, Long> {

    /** Lịch sử nạp, mới nhất trước. */
    List<SavingDeposit> findByGoalIdOrderByDepositDateDescIdDesc(Long goalId);
}
