package com.fintrack.saving.dto;

/** Kết quả nạp tiền. justCompleted = true khi chính lần nạp này làm mục tiêu hoàn thành. */
public record DepositResult(GoalResponse goal, boolean justCompleted) {}
