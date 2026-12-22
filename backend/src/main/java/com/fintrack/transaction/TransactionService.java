package com.fintrack.transaction;

import com.fintrack.category.Category;
import com.fintrack.category.CategoryService;
import com.fintrack.category.dto.CategoryRef;
import com.fintrack.common.dto.TxnType;
import com.fintrack.common.event.BudgetAlert;
import com.fintrack.common.event.BudgetKey;
import com.fintrack.common.event.TransactionChangedEvent;
import com.fintrack.common.exception.AppException;
import com.fintrack.transaction.dto.TransactionChangeResponse;
import com.fintrack.transaction.dto.TransactionRequest;
import com.fintrack.transaction.dto.TransactionPage;
import com.fintrack.transaction.dto.TransactionResponse;
import java.time.Clock;
import java.time.LocalDate;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
class TransactionService {
    private final TransactionRepository repository;
    private final CategoryService categories;
    private final ApplicationEventPublisher events;
    private final Clock clock;

    TransactionService(TransactionRepository repository, CategoryService categories,
            ApplicationEventPublisher events, Clock clock) {
        this.repository = repository;
        this.categories = categories;
        this.events = events;
        this.clock = clock;
    }

    @Transactional(readOnly = true, isolation = Isolation.REPEATABLE_READ)
    TransactionPage list(long userId, TransactionFilter filter, int page, int size) {
        var dates = filter.resolveDates(LocalDate.now(clock).getYear());
        String pattern = TransactionFilter.notePattern(filter.query());
        var pageable = PageRequest.of(page, size);
        var summary = repository.summarizeFiltered(userId, dates.from(), dates.to(), filter.type(),
                filter.categoryId(), pattern);
        List<Transaction> rows = pageable.getOffset() >= summary.getTotalItems()
                ? List.of()
                : repository.findFiltered(userId, dates.from(), dates.to(), filter.type(), filter.categoryId(),
                        pattern, pageable);
        var categoryIds = rows.stream().map(Transaction::getCategoryId).distinct().toList();
        var byId = categories.getByIds(categoryIds);
        var items = rows.stream()
                .map(row -> TransactionResponse.from(row, CategoryRef.from(requireCategory(byId.get(row.getCategoryId())))))
                .toList();
        return TransactionPage.from(new PageImpl<>(items, pageable, summary.getTotalItems()),
                summary.getIncome(), summary.getExpense());
    }

    @Transactional(readOnly = true)
    TransactionResponse get(long userId, long id) {
        Transaction transaction = repository.findByIdAndUserId(id, userId).orElseThrow(AppException::notFound);
        return TransactionResponse.from(transaction, CategoryRef.from(existingCategory(transaction.getCategoryId())));
    }

    @Transactional
    TransactionChangeResponse create(long userId, TransactionRequest request) {
        Category category = categories.getUsable(userId, request.categoryId());
        requireMatchingType(category, request.type());
        Transaction transaction = new Transaction();
        transaction.setUserId(userId);
        transaction.setCreatedAt(clock.instant());
        apply(transaction, request);
        repository.saveAndFlush(transaction);

        Set<BudgetKey> affected = new HashSet<>();
        addExpenseKey(affected, transaction);
        return response(transaction, category, publish(userId, affected));
    }

    @Transactional
    TransactionChangeResponse update(long userId, long id, TransactionRequest request) {
        Transaction transaction = lockOwned(userId, id);
        Category category = transaction.getCategoryId().equals(request.categoryId())
                ? existingCategory(request.categoryId())
                : categories.getUsable(userId, request.categoryId());
        requireMatchingType(category, request.type());

        Set<BudgetKey> affected = new HashSet<>();
        addExpenseKey(affected, transaction);
        apply(transaction, request);
        addExpenseKey(affected, transaction);
        repository.flush();
        return response(transaction, category, publish(userId, affected));
    }

    @Transactional
    void delete(long userId, long id) {
        Transaction transaction = lockOwned(userId, id);
        Set<BudgetKey> affected = new HashSet<>();
        addExpenseKey(affected, transaction);
        repository.delete(transaction);
        repository.flush();
        publish(userId, affected);
    }

    private Transaction lockOwned(long userId, long id) {
        return repository.findOwnedForUpdate(id, userId).orElseThrow(AppException::notFound);
    }

    private Category existingCategory(long id) {
        return requireCategory(categories.getByIds(List.of(id)).get(id));
    }

    private static Category requireCategory(Category category) {
        if (category == null) {
            throw AppException.notFound();
        }
        return category;
    }

    private static void requireMatchingType(Category category, TxnType type) {
        if (category.getType() != type) {
            throw AppException.conflict("CATEGORY_TYPE_MISMATCH", "Danh mục không cùng loại với giao dịch");
        }
    }

    private static void apply(Transaction transaction, TransactionRequest request) {
        transaction.setType(request.type());
        transaction.setAmount(request.amount());
        transaction.setCategoryId(request.categoryId());
        transaction.setTxnDate(request.txnDate());
        transaction.setNote(request.note());
    }

    private static void addExpenseKey(Set<BudgetKey> affected, Transaction transaction) {
        if (transaction.getType() == TxnType.EXPENSE) {
            var date = transaction.getTxnDate();
            affected.add(new BudgetKey(date.getYear(), date.getMonthValue(), transaction.getCategoryId()));
        }
    }

    private List<BudgetAlert> publish(long userId, Set<BudgetKey> affected) {
        if (affected.isEmpty()) {
            return List.of();
        }
        var event = new TransactionChangedEvent(userId, Set.copyOf(affected));
        events.publishEvent(event);
        return List.copyOf(event.alerts());
    }

    private static TransactionChangeResponse response(
            Transaction transaction, Category category, List<BudgetAlert> alerts) {
        return new TransactionChangeResponse(TransactionResponse.from(transaction, CategoryRef.from(category)), alerts);
    }
}
