package com.fengshi.plan.web.dto;

/**
 * 规划结果：新增任务的绝对起止。
 */
public class SlotDto {

    private String id;
    private String startAt;
    private String endAt;

    public SlotDto() {
    }

    public SlotDto(String id, String startAt, String endAt) {
        this.id = id;
        this.startAt = startAt;
        this.endAt = endAt;
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getStartAt() {
        return startAt;
    }

    public void setStartAt(String startAt) {
        this.startAt = startAt;
    }

    public String getEndAt() {
        return endAt;
    }

    public void setEndAt(String endAt) {
        this.endAt = endAt;
    }
}
