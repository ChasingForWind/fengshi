package com.fengshi.plan.web.dto;

/**
 * 小程序传入的单条任务。
 */
public class TaskDto {

    private String id;
    private String title;
    /** block | micro */
    private String type;
    private int durationMin;
    private boolean scheduled;
    private String startAt;
    private String endAt;

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getType() {
        return type;
    }

    public void setType(String type) {
        this.type = type;
    }

    public int getDurationMin() {
        return durationMin;
    }

    public void setDurationMin(int durationMin) {
        this.durationMin = durationMin;
    }

    public boolean isScheduled() {
        return scheduled;
    }

    public void setScheduled(boolean scheduled) {
        this.scheduled = scheduled;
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

    public boolean isBlock() {
        return "block".equalsIgnoreCase(type);
    }

    public boolean isMicro() {
        return "micro".equalsIgnoreCase(type);
    }
}
