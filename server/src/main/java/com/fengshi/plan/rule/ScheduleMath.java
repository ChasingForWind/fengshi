package com.fengshi.plan.rule;

import com.fengshi.plan.web.dto.SlotDto;

import java.util.ArrayList;
import java.util.List;

/**
 * 分钟与 HH:mm 换算，以及从某起点按序接排。
 */
public final class ScheduleMath {

    public static final int DAY_START_MIN = 8 * 60;

    private ScheduleMath() {
    }

    public static String minutesToHHmm(int totalMin) {
        int m = ((totalMin % (24 * 60)) + (24 * 60)) % (24 * 60);
        int h = m / 60;
        int min = m % 60;
        return String.format("%02d:%02d", h, min);
    }

    public static int hhmmToMinutes(String hhmm) {
        if (hhmm == null || !hhmm.contains(":")) {
            return DAY_START_MIN;
        }
        String[] parts = hhmm.split(":");
        try {
            return Integer.parseInt(parts[0].trim()) * 60 + Integer.parseInt(parts[1].trim());
        } catch (NumberFormatException e) {
            return DAY_START_MIN;
        }
    }

    public static List<SlotDto> packFrom(int startMin, List<TimedItem> items) {
        List<SlotDto> slots = new ArrayList<>();
        int cursor = startMin;
        for (TimedItem item : items) {
            int duration = Math.max(1, item.durationMin());
            slots.add(new SlotDto(item.id(), minutesToHHmm(cursor), minutesToHHmm(cursor + duration)));
            cursor += duration;
        }
        return slots;
    }

    public record TimedItem(String id, int durationMin) {
    }
}
