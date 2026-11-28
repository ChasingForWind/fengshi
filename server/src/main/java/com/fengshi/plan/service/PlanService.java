package com.fengshi.plan.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fengshi.plan.deepseek.DeepSeekClient;
import com.fengshi.plan.rule.RulePlanner;
import com.fengshi.plan.rule.ScheduleMath;
import com.fengshi.plan.web.dto.PlanRequest;
import com.fengshi.plan.web.dto.PlanResponse;
import com.fengshi.plan.web.dto.SlotDto;
import com.fengshi.plan.web.dto.TaskDto;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

@Service
public class PlanService {

    private static final Logger log = LoggerFactory.getLogger(PlanService.class);

    private final DeepSeekClient deepSeekClient;
    private final RulePlanner rulePlanner;
    private final ObjectMapper objectMapper;

    public PlanService(DeepSeekClient deepSeekClient, RulePlanner rulePlanner, ObjectMapper objectMapper) {
        this.deepSeekClient = deepSeekClient;
        this.rulePlanner = rulePlanner;
        this.objectMapper = objectMapper;
    }

    public PlanResponse plan(PlanRequest request) {
        List<TaskDto> tasks = request.getTasks() != null ? request.getTasks() : List.of();
        List<TaskDto> news = tasks.stream().filter(t -> !t.isScheduled()).toList();
        if (news.isEmpty()) {
            throw new NoNewTasksException("没有新增任务");
        }

        if (deepSeekClient.hasApiKey()) {
            try {
                String content = deepSeekClient.complete(systemPrompt(), userPrompt(tasks, news));
                List<SlotDto> parsed = parseSlots(content);
                if (validate(parsed, tasks, news)) {
                    log.info("plan source=deepseek newCount={}", parsed.size());
                    return new PlanResponse(parsed, "deepseek");
                }
                log.info("deepseek slots invalid, using fallback");
            } catch (Exception e) {
                log.error("deepseek plan failed, using fallback", e);
            }
        } else {
            log.info("deepseek api key missing, using fallback");
        }

        List<SlotDto> fallback = rulePlanner.plan(tasks);
        log.info("plan source=fallback newCount={}", fallback.size());
        return new PlanResponse(fallback, "fallback");
    }

    private String systemPrompt() {
        return """
                你是时间规划助手。只输出一个 JSON 数组，不要 Markdown，不要解释。
                数组元素形如 {"id":"...","startAt":"HH:mm","endAt":"HH:mm"}。
                规则：
                1. 只为新增任务（scheduled=false）生成时段，不要改已排任务。
                2. 排布模式：每个大块任务后面穿插若干微任务；微任务在各大块后尽量均分。
                3. 若只有大块或只有微任务，按顺序接排。
                4. endAt - startAt 必须等于该任务 durationMin（分钟）。
                5. 不要与已排任务的时间明显重叠；新增整体接在已排最大 endAt 之后，若无已排则从 08:00 开始。
                """;
    }

    private String userPrompt(List<TaskDto> all, List<TaskDto> news) {
        try {
            Map<String, Object> payload = Map.of(
                    "allTasks", all,
                    "newTasksOnly", news
            );
            return "请为 newTasksOnly 规划绝对起止时间。数据如下：\n"
                    + objectMapper.writerWithDefaultPrettyPrinter().writeValueAsString(payload);
        } catch (Exception e) {
            throw new IllegalStateException("build user prompt failed", e);
        }
    }

    List<SlotDto> parseSlots(String content) throws Exception {
        String json = extractJsonArray(content);
        return objectMapper.readValue(json, new TypeReference<List<SlotDto>>() {
        });
    }

    static String extractJsonArray(String content) {
        String trimmed = content.trim();
        int start = trimmed.indexOf('[');
        int end = trimmed.lastIndexOf(']');
        if (start >= 0 && end > start) {
            return trimmed.substring(start, end + 1);
        }
        return trimmed;
    }

    boolean validate(List<SlotDto> slots, List<TaskDto> all, List<TaskDto> news) {
        if (slots == null || slots.isEmpty()) {
            return false;
        }
        Set<String> newIds = news.stream().map(TaskDto::getId).collect(Collectors.toSet());
        Map<String, TaskDto> newMap = news.stream().collect(Collectors.toMap(TaskDto::getId, t -> t, (a, b) -> a));

        List<SlotDto> filtered = new ArrayList<>();
        for (SlotDto slot : slots) {
            if (slot.getId() == null || !newIds.contains(slot.getId())) {
                continue;
            }
            TaskDto task = newMap.get(slot.getId());
            if (task == null) {
                continue;
            }
            if (slot.getStartAt() == null || slot.getEndAt() == null) {
                return false;
            }
            int start = ScheduleMath.hhmmToMinutes(slot.getStartAt());
            int end = ScheduleMath.hhmmToMinutes(slot.getEndAt());
            if (end - start != Math.max(1, task.getDurationMin())) {
                return false;
            }
            filtered.add(slot);
        }
        if (filtered.size() != news.size()) {
            return false;
        }
        // 丢弃已排 id 后，必须正好覆盖全部新增
        slots.clear();
        slots.addAll(filtered);
        return true;
    }

    public static class NoNewTasksException extends RuntimeException {
        public NoNewTasksException(String message) {
            super(message);
        }
    }
}
