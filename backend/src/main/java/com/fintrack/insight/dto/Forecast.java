package com.fintrack.insight.dto;

/** Dự báo chi của tháng hiện tại. daysPassed tính cả hôm nay. */
public record Forecast(long spent, long forecast, int daysPassed, int daysInMonth) {}
