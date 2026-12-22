package com.fintrack.budget;

import com.fintrack.common.event.BudgetAlert;
import com.fintrack.common.event.BudgetKey;
import java.util.List;
import java.util.Set;
import org.springframework.stereotype.Service;

/** UC08. Thuật toán và các ràng buộc bắt buộc ở ARCHITECTURE.md mục 8.2. */
@Service
public class BudgetAlertService {

    /** So mức chi mới với last_alert_level, trả về các cảnh báo vừa phát sinh. */
    public List<BudgetAlert> check(long userId, Set<BudgetKey> affected) {
        // UC07 đã nối luồng gọi. UC08 sẽ bổ sung cập nhật trạng thái và phát cảnh báo.
        return List.of();
    }
}
