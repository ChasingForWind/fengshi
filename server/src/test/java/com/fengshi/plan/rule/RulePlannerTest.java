package com.fengshi.plan.rule;

import com.fengshi.plan.web.dto.SlotDto;
import com.fengshi.plan.web.dto.TaskDto;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class RulePlannerTest {

    private final RulePlanner rulePlanner = new RulePlanner();

    @Test
    void distributesMicrosEvenlyAfterEachNewBlock() {
        TaskDto scheduled = task("old", "block", 60, true, "08:00", "09:00");
        TaskDto b1 = task("B1", "block", 30, false, null, null);
        TaskDto m1 = task("m1", "micro", 8, false, null, null);
        TaskDto m2 = task("m2", "micro", 8, false, null, null);
        TaskDto m3 = task("m3", "micro", 8, false, null, null);

        List<SlotDto> slots = rulePlanner.plan(List.of(scheduled, b1, m1, m2, m3));

        assertThat(slots).extracting(SlotDto::getId).containsExactly("B1", "m1", "m2", "m3");
        assertThat(slots.get(0).getStartAt()).isEqualTo("09:00");
        assertThat(slots.get(0).getEndAt()).isEqualTo("09:30");
        assertThat(slots.get(1).getStartAt()).isEqualTo("09:30");
        assertThat(slots.get(3).getEndAt()).isEqualTo("09:54");
    }

    @Test
    void splitsMicrosAcrossTwoBlocks() {
        TaskDto b1 = task("B1", "block", 20, false, null, null);
        TaskDto b2 = task("B2", "block", 20, false, null, null);
        TaskDto m1 = task("m1", "micro", 5, false, null, null);
        TaskDto m2 = task("m2", "micro", 5, false, null, null);
        TaskDto m3 = task("m3", "micro", 5, false, null, null);

        List<SlotDto> slots = rulePlanner.plan(List.of(b1, b2, m1, m2, m3));

        // 3 micros / 2 blocks → first block gets 2, second gets 1
        assertThat(slots).extracting(SlotDto::getId).containsExactly("B1", "m1", "m2", "B2", "m3");
        assertThat(slots.get(0).getStartAt()).isEqualTo("08:00");
    }

    private static TaskDto task(String id, String type, int duration, boolean scheduled, String start, String end) {
        TaskDto t = new TaskDto();
        t.setId(id);
        t.setTitle(id);
        t.setType(type);
        t.setDurationMin(duration);
        t.setScheduled(scheduled);
        t.setStartAt(start);
        t.setEndAt(end);
        return t;
    }
}
