package com.fintrack.common.event;

import java.util.ArrayList;
import java.util.List;
import java.util.Set;

/**
 * transaction phát, budget lắng nghe đồng bộ trong cùng transaction CSDL.
 * alerts là danh sách rỗng sửa được, listener điền kết quả vào đây. Xem ARCHITECTURE.md mục 8.2.
 */
public record TransactionChangedEvent(long userId, Set<BudgetKey> affected, List<BudgetAlert> alerts) {
    public TransactionChangedEvent(long userId, Set<BudgetKey> affected) {
        this(userId, affected, new ArrayList<>());
    }
}
