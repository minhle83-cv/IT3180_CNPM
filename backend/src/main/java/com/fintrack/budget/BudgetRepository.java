package com.fintrack.budget;

import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

public interface BudgetRepository extends JpaRepository<Budget, Long> {

    @Query("""
            select b from Budget b where b.userId = :userId and b.year = :year and b.month = :month
            order by case when b.categoryId is null then 0 else 1 end, b.id
            """)
    List<Budget> findForMonth(long userId, int year, int month);

    Optional<Budget> findByIdAndUserId(long id, long userId);

    Optional<AlertScope> findScopeByIdAndUserId(long id, long userId);

    interface AlertScope {
        int getYear();
        int getMonth();
        Long getCategoryId();
    }

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            select b from Budget b where b.userId = :userId and b.year = :year and b.month = :month
            and (b.categoryId is null or b.categoryId in :categoryIds)
            order by b.id
            """)
    List<Budget> lockForAlert(long userId, int year, int month, Set<Long> categoryIds);

    boolean existsByUserIdAndYearAndMonthAndCategoryId(long userId, int year, int month, Long categoryId);

    // Chỉ chép hạn mức đã hợp lệ từ bản ghi nguồn. UNIQUE xử lý cả bản sao đồng thời.
    @Modifying
    @Query(value = """
            INSERT IGNORE INTO budgets (user_id, category_id, year, month, limit_amount)
            SELECT user_id, category_id, :year, :month, limit_amount
            FROM budgets WHERE id = :sourceId AND user_id = :userId
            """, nativeQuery = true)
    int copyIfMissing(long userId, long sourceId, int year, int month);
}
