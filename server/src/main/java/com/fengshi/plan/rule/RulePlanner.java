package com.fengshi.plan.rule;

import com.fengshi.plan.web.dto.SlotDto;
import com.fengshi.plan.web.dto.TaskDto;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;

/**
 * 规则兜底：大块后均分微任务，再从已排最大结束（或 08:00）接排出绝对时间。
 */
@Component
public class RulePlanner {

    public List<SlotDto> plan(List<TaskDto> all) {
        List<TaskDto> tasks = all != null ? all : List.of();
        List<TaskDto> news = tasks.stream().filter(t -> !t.isScheduled()).toList();
        if (news.isEmpty()) {
            return List.of();
        }

        int cursor = cursorStart(tasks);
        List<TaskDto> ordered = orderBlockThenEvenMicros(news);
        List<ScheduleMath.TimedItem> items = ordered.stream()
                .map(t -> new ScheduleMath.TimedItem(t.getId(), t.getDurationMin()))
                .toList();
        return ScheduleMath.packFrom(cursor, items);
    }

    /** 已排最大 end，若无已排则 08:00。 */
    int cursorStart(List<TaskDto> tasks) {
        int max = ScheduleMath.DAY_START_MIN;
        boolean any = false;
        for (TaskDto t : tasks) {
            if (t.isScheduled() && t.getEndAt() != null && !t.getEndAt().isBlank()) {
                any = true;
                max = Math.max(max, ScheduleMath.hhmmToMinutes(t.getEndAt()));
            }
        }
        return any ? max : ScheduleMath.DAY_START_MIN;
    }

    /**
     * 保持新增大块相对顺序；微任务按顺序均分到各大块后。
     * 无大块时微任务原序接排。
     */
    List<TaskDto> orderBlockThenEvenMicros(List<TaskDto> news) {
        List<TaskDto> blocks = new ArrayList<>();
        List<TaskDto> micros = new ArrayList<>();
        for (TaskDto t : news) {
            if (t.isBlock()) {
                blocks.add(t);
            } else {
                micros.add(t);
            }
        }
        if (blocks.isEmpty()) {
            return new ArrayList<>(micros);
        }

        int n = blocks.size();
        int m = micros.size();
        int base = m / n;
        int rem = m % n;

        List<TaskDto> ordered = new ArrayList<>();
        int microIndex = 0;
        for (int i = 0; i < n; i++) {
            ordered.add(blocks.get(i));
            int take = base + (i < rem ? 1 : 0);
            for (int j = 0; j < take; j++) {
                ordered.add(micros.get(microIndex++));
            }
        }
        return ordered;
    }
}
