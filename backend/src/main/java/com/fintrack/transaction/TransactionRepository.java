package com.fintrack.transaction;

import com.fintrack.common.dto.TxnType;
import com.fintrack.transaction.dto.CategorySum;
import com.fintrack.transaction.dto.Totals;
import jakarta.persistence.LockModeType;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.NativeQuery;
import org.springframework.data.jpa.repository.Query;

public interface TransactionRepository extends JpaRepository<Transaction, Long> {

    String FILTERED = """
            from Transaction t
            where t.userId = :userId
              and (:start is null or t.txnDate >= :start)
              and (:end is null or t.txnDate <= :end)
              and (:type is null or t.type = :type)
              and (:categoryId is null or t.categoryId = :categoryId)
              and (:pattern is null or t.note like :pattern escape '!')
            """;

    @Query("select t " + FILTERED + " order by t.txnDate desc, t.id desc")
    List<Transaction> findFiltered(long userId, LocalDate start, LocalDate end,
            TxnType type, Long categoryId, String pattern, Pageable pageable);

    @Query("""
            select count(t) as totalItems,
                   coalesce(sum(case when t.type = INCOME then t.amount else 0 end), 0) as income,
                   coalesce(sum(case when t.type = EXPENSE then t.amount else 0 end), 0) as expense
            """ + FILTERED)
    FilteredSummary summarizeFiltered(long userId, LocalDate start, LocalDate end,
            TxnType type, Long categoryId, String pattern);

    interface FilteredSummary {
        long getTotalItems();
        long getIncome();
        long getExpense();
    }

    Optional<Transaction> findByIdAndUserId(long id, long userId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select t from Transaction t where t.id = :id and t.userId = :userId")
    Optional<Transaction> findOwnedForUpdate(long id, long userId);

    @Query("""
            select coalesce(sum(t.amount), 0) from Transaction t
            where t.userId = :userId and t.type = EXPENSE
              and t.txnDate between :start and :end
              and (:categoryId is null or t.categoryId = :categoryId)
            """)
    long sumExpense(long userId, LocalDate start, LocalDate end, Long categoryId);

    @Query("""
            select new com.fintrack.transaction.dto.Totals(
                coalesce(sum(case when t.type = INCOME then t.amount else 0 end), 0),
                coalesce(sum(case when t.type = EXPENSE then t.amount else 0 end), 0))
            from Transaction t
            where t.userId = :userId and t.txnDate between :start and :end
            """)
    Totals totals(long userId, LocalDate start, LocalDate end);

    @Query("""
            select new com.fintrack.transaction.dto.CategorySum(t.categoryId, sum(t.amount))
            from Transaction t
            where t.userId = :userId and t.type = :type and t.txnDate between :start and :end
            group by t.categoryId
            order by sum(t.amount) desc, t.categoryId
            """)
    List<CategorySum> sumByCategory(long userId, TxnType type, LocalDate start, LocalDate end);

    interface PeriodRow {
        String getBucket();
        long getTransactionCount();
        long getIncome();
        long getExpense();
    }

    String PERIOD_TOTALS = """
            select date_format(txn_date, :dateFormat) as bucket, count(*) as transactionCount,
                   sum(case when type = 'INCOME' then amount else 0 end) as income,
                   sum(case when type = 'EXPENSE' then amount else 0 end) as expense
            from transactions
            where txn_date between :start and :end
            """;

    @NativeQuery(PERIOD_TOTALS + " and user_id = :userId group by bucket")
    List<PeriodRow> sumByPeriod(long userId, LocalDate start, LocalDate end, String dateFormat);

    @NativeQuery(PERIOD_TOTALS + " group by bucket")
    List<PeriodRow> systemStats(LocalDate start, LocalDate end, String dateFormat);

    @NativeQuery("""
            select category_id from transactions
            where user_id = :userId and type = :type and note like :pattern escape '!'
            group by category_id
            order by count(*) desc, category_id
            limit 1
            """)
    Optional<Long> topCategoryByNote(long userId, String type, String pattern);

    long countByUserId(long userId);

    @Query("select max(t.txnDate) from Transaction t where t.userId = :userId")
    Optional<LocalDate> lastActivity(long userId);
}
