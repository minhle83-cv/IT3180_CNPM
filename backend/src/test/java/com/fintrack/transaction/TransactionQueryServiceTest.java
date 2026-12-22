package com.fintrack.transaction;

import static com.fintrack.common.dto.GroupBy.DAY;
import static com.fintrack.common.dto.GroupBy.MONTH;
import static com.fintrack.common.dto.TxnType.EXPENSE;
import static com.fintrack.common.dto.TxnType.INCOME;
import static org.assertj.core.api.Assertions.assertThat;

import com.fintrack.common.dto.Period;
import com.fintrack.support.IntegrationTest;
import com.fintrack.transaction.dto.CategorySum;
import com.fintrack.transaction.dto.PeriodSum;
import com.fintrack.transaction.dto.SystemStat;
import com.fintrack.transaction.dto.Totals;
import com.fintrack.user.User;
import java.time.LocalDate;
import java.time.YearMonth;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

class TransactionQueryServiceTest extends IntegrationTest {

    private static final YearMonth FEBRUARY = YearMonth.of(2024, 2);
    private static final Period LEAP_WEEK = new Period(LocalDate.of(2024, 2, 28), LocalDate.of(2024, 3, 1));

    @Autowired private TransactionQueryService queries;
    private User owner;
    private User other;
    private long food;
    private long travel;
    private long salary;

    @BeforeEach
    void setUp() {
        owner = createUser("owner@example.com");
        other = createUser("other@example.com");
        food = systemCategoryId("Ăn uống", "EXPENSE");
        travel = systemCategoryId("Đi lại", "EXPENSE");
        salary = systemCategoryId("Lương", "INCOME");
    }

    @Test
    void monthlyExpenseIncludesBothBoundariesAndOnlyTheRequestedOwnerAndCategory() {
        insertTransaction(owner, food, "EXPENSE", 100, "2024-01-31", null);
        insertTransaction(owner, food, "EXPENSE", 10, "2024-02-01", null);
        insertTransaction(owner, food, "EXPENSE", 20, "2024-02-29", null);
        insertTransaction(owner, travel, "EXPENSE", 40, "2024-02-15", null);
        insertTransaction(owner, salary, "INCOME", 80, "2024-02-29", null);
        insertTransaction(owner, travel, "EXPENSE", 100, "2024-03-01", null);
        insertTransaction(other, food, "EXPENSE", 200, "2024-02-29", null);

        assertThat(queries.sumExpense(owner.getId(), FEBRUARY, null)).isEqualTo(70);
        assertThat(queries.sumExpense(owner.getId(), FEBRUARY, food)).isEqualTo(30);
        assertThat(queries.sumExpense(other.getId(), FEBRUARY, travel)).isZero();
        assertThat(queries.sumExpense(other.getId(), FEBRUARY, null)).isEqualTo(200);
    }

    @Test
    void totalsAndCategoryRankingUseLongAmountsAndAnInclusiveDateRange() {
        insertTransaction(owner, food, "EXPENSE", 50, "2024-02-27", null);
        insertTransaction(owner, food, "EXPENSE", 30, "2024-02-28", null);
        insertTransaction(owner, travel, "EXPENSE", 5_000_000_000L, "2024-02-29", null);
        insertTransaction(owner, food, "EXPENSE", 20, "2024-03-01", null);
        insertTransaction(owner, salary, "INCOME", 6_000_000_000L, "2024-03-01", null);
        insertTransaction(owner, salary, "INCOME", 500, "2024-03-02", null);
        insertTransaction(other, food, "EXPENSE", 100, "2024-02-29", null);
        insertTransaction(other, salary, "INCOME", 700, "2024-02-28", null);

        assertThat(queries.totals(owner.getId(), LEAP_WEEK)).isEqualTo(new Totals(6_000_000_000L, 5_000_000_050L));
        assertThat(queries.sumByCategory(owner.getId(), EXPENSE, LEAP_WEEK))
                .containsExactly(new CategorySum(travel, 5_000_000_000L), new CategorySum(food, 50));
        assertThat(queries.sumByCategory(owner.getId(), INCOME, LEAP_WEEK))
                .containsExactly(new CategorySum(salary, 6_000_000_000L));
    }

    @Test
    void dailyTrendSeparatesUsersWhileSystemStatsCombineThem() {
        insertTransaction(owner, food, "EXPENSE", 20, "2024-02-28", null);
        insertTransaction(owner, travel, "EXPENSE", 30, "2024-02-28", null);
        insertTransaction(other, salary, "INCOME", 100, "2024-02-28", null);
        insertTransaction(owner, salary, "INCOME", 70, "2024-03-01", null);
        insertTransaction(other, food, "EXPENSE", 200, "2024-03-02", null);

        assertThat(queries.sumByPeriod(owner.getId(), LEAP_WEEK, DAY)).containsExactly(
                new PeriodSum("2024-02-28", 0, 50),
                new PeriodSum("2024-02-29", 0, 0),
                new PeriodSum("2024-03-01", 70, 0));
        assertThat(queries.systemStats(LEAP_WEEK, DAY)).containsExactly(
                new SystemStat("2024-02-28", 3, 100, 50),
                new SystemStat("2024-02-29", 0, 0, 0),
                new SystemStat("2024-03-01", 1, 70, 0));
    }

    @Test
    void partialMonthsAcrossYearsKeepTheExactDateBoundsAndFillGaps() {
        Period period = new Period(LocalDate.of(2023, 12, 31), LocalDate.of(2024, 2, 2));
        insertTransaction(owner, salary, "INCOME", 300, "2023-12-30", null);
        insertTransaction(owner, food, "EXPENSE", 50, "2023-12-31", null);
        insertTransaction(owner, salary, "INCOME", 60, "2024-02-01", null);
        insertTransaction(other, food, "EXPENSE", 20, "2024-02-02", null);
        insertTransaction(owner, salary, "INCOME", 400, "2024-02-03", null);

        assertThat(queries.sumByPeriod(owner.getId(), period, MONTH)).containsExactly(
                new PeriodSum("2023-12", 0, 50), new PeriodSum("2024-01", 0, 0), new PeriodSum("2024-02", 60, 0));
        assertThat(queries.systemStats(period, MONTH)).containsExactly(
                new SystemStat("2023-12", 1, 0, 50),
                new SystemStat("2024-01", 0, 0, 0),
                new SystemStat("2024-02", 2, 60, 20));
    }

    @Test
    void noteSuggestionRanksByFrequencyAndIgnoresCaseAndAccents() {
        insertTransaction(owner, food, "EXPENSE", 10, "2024-01-01", "Cà phê sáng");
        insertTransaction(owner, food, "EXPENSE", 20, "2024-01-02", "Uống cà phê");
        insertTransaction(owner, travel, "EXPENSE", 500, "2024-01-03", "Đi cà phê");
        insertTransaction(owner, salary, "INCOME", 500, "2024-01-04", "Quán cà phê");
        insertTransaction(other, travel, "EXPENSE", 50, "2024-01-05", "Cà phê");

        assertThat(queries.topCategoryByNote(owner.getId(), EXPENSE, " CA PHE ")).contains(food);
        assertThat(queries.topCategoryByNote(owner.getId(), INCOME, "ca phe")).contains(salary);
        assertThat(queries.topCategoryByNote(other.getId(), EXPENSE, "ca phe")).contains(travel);
        assertThat(queries.topCategoryByNote(other.getId(), INCOME, "ca phe")).isEmpty();
    }

    @Test
    void noteSearchTreatsWildcardsAndEscapeCharacterLiterally() {
        insertTransaction(owner, food, "EXPENSE", 10, "2024-01-01", "Giảm 50% mã A_B!");
        insertTransaction(owner, travel, "EXPENSE", 20, "2024-01-02", "Giảm 500 mã AXB");
        insertTransaction(owner, travel, "EXPENSE", 30, "2024-01-03", "Giảm 501 mã AYB");
        insertTransaction(owner, travel, "EXPENSE", 40, "2024-01-04", null);

        assertThat(queries.topCategoryByNote(owner.getId(), EXPENSE, "50%")).contains(food);
        assertThat(queries.topCategoryByNote(owner.getId(), EXPENSE, "A_B")).contains(food);
        assertThat(queries.topCategoryByNote(owner.getId(), EXPENSE, "!")).contains(food);
        assertThat(queries.topCategoryByNote(owner.getId(), EXPENSE, "   ")).isEmpty();
        assertThat(queries.topCategoryByNote(owner.getId(), EXPENSE, "Không có")).isEmpty();
    }

    @Test
    void countAndLastTransactionDateAreScopedPerUser() {
        long before = queries.countAll();
        insertTransaction(owner, food, "EXPENSE", 10, "2024-02-10", null);
        insertTransaction(owner, salary, "INCOME", 20, "2024-01-02", null);
        insertTransaction(other, travel, "EXPENSE", 30, "2024-03-03", null);

        assertThat(queries.countByUser(owner.getId())).isEqualTo(2);
        assertThat(queries.countByUser(other.getId())).isEqualTo(1);
        assertThat(queries.lastActivity(owner.getId())).contains(LocalDate.of(2024, 2, 10));
        assertThat(queries.countAll()).isEqualTo(before + 3);
    }

    @Test
    void userWithNoTransactionsGetsZeroOrEmptyResults() {
        Period day = new Period(LocalDate.of(2024, 2, 1), LocalDate.of(2024, 2, 1));
        insertTransaction(other, food, "EXPENSE", 500, "2024-02-01", "Trưa");
        long id = owner.getId();
        assertThat(queries.totals(id, day)).isEqualTo(new Totals(0, 0));
        assertThat(queries.sumByCategory(id, EXPENSE, day)).isEmpty();
        assertThat(queries.sumByPeriod(id, day, DAY)).containsExactly(new PeriodSum("2024-02-01", 0, 0));
        assertThat(queries.topCategoryByNote(id, EXPENSE, "Trưa")).isEmpty();
        assertThat(queries.lastActivity(id)).isEmpty();
        assertThat(queries.countByUser(id)).isZero();
    }
}
