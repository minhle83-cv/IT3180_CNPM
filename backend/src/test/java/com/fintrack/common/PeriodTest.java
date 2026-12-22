package com.fintrack.common;

import static org.junit.jupiter.api.Assertions.assertEquals;

import com.fintrack.common.dto.Period;
import java.time.LocalDate;
import org.junit.jupiter.api.Test;

class PeriodTest {

    @Test
    void kyTruocCoCungSoNgay() {
        Period period = new Period(LocalDate.of(2026, 3, 1), LocalDate.of(2026, 3, 31));
        assertEquals(31, period.days());
        assertEquals(new Period(LocalDate.of(2026, 1, 29), LocalDate.of(2026, 2, 28)), period.previous());
    }
}
