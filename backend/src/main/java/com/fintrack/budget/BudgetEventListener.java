package com.fintrack.budget;

import com.fintrack.common.event.TransactionChangedEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

@Component
public class BudgetEventListener {

    private final BudgetAlertService alerts;

    public BudgetEventListener(BudgetAlertService alerts) {
        this.alerts = alerts;
    }

    @EventListener
    @Transactional(propagation = Propagation.MANDATORY)
    public void onTransactionChanged(TransactionChangedEvent event) {
        if (!event.affected().isEmpty()) {
            event.alerts().addAll(alerts.check(event.userId(), event.affected()));
        }
    }
}
