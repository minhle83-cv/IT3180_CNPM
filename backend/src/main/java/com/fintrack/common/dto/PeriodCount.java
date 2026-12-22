package com.fintrack.common.dto;

/** period là yyyy-MM-dd hoặc yyyy-MM, tùy GroupBy. */
public record PeriodCount(String period, long count) {}
