package com.fengshi.plan.web.dto;

import java.util.ArrayList;
import java.util.List;

public class PlanRequest {

    private List<TaskDto> tasks = new ArrayList<>();

    public List<TaskDto> getTasks() {
        return tasks;
    }

    public void setTasks(List<TaskDto> tasks) {
        this.tasks = tasks != null ? tasks : new ArrayList<>();
    }
}
