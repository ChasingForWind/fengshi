package com.fengshi.plan.web.dto;

import java.util.ArrayList;
import java.util.List;

public class PlanResponse {

    private List<SlotDto> slots = new ArrayList<>();
    /** deepseek | fallback */
    private String source;

    public PlanResponse() {
    }

    public PlanResponse(List<SlotDto> slots, String source) {
        this.slots = slots != null ? slots : new ArrayList<>();
        this.source = source;
    }

    public List<SlotDto> getSlots() {
        return slots;
    }

    public void setSlots(List<SlotDto> slots) {
        this.slots = slots;
    }

    public String getSource() {
        return source;
    }

    public void setSource(String source) {
        this.source = source;
    }
}
