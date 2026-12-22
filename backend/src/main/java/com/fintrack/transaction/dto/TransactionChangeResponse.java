package com.fintrack.transaction.dto;

import com.fintrack.common.event.BudgetAlert;
import java.util.List;

public record TransactionChangeResponse(TransactionResponse transaction, List<BudgetAlert> alerts) {}
