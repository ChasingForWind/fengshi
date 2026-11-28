package com.fengshi.plan.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fengshi.plan.deepseek.DeepSeekClient;
import com.fengshi.plan.rule.RulePlanner;
import com.fengshi.plan.web.dto.PlanRequest;
import com.fengshi.plan.web.dto.PlanResponse;
import com.fengshi.plan.web.dto.TaskDto;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class PlanServiceTest {

    @Mock
    DeepSeekClient deepSeekClient;

    private PlanService service() {
        return new PlanService(deepSeekClient, new RulePlanner(), new ObjectMapper());
    }

    @Test
    void noNewTasksThrows() {
        PlanRequest req = new PlanRequest();
        TaskDto t = new TaskDto();
        t.setId("a");
        t.setType("block");
        t.setDurationMin(30);
        t.setScheduled(true);
        t.setStartAt("08:00");
        t.setEndAt("08:30");
        req.setTasks(List.of(t));

        assertThatThrownBy(() -> service().plan(req))
                .isInstanceOf(PlanService.NoNewTasksException.class);
    }

    @Test
    void invalidDeepSeekFallsBack() throws Exception {
        when(deepSeekClient.hasApiKey()).thenReturn(true);
        when(deepSeekClient.complete(anyString(), anyString())).thenReturn("not-json");

        PlanRequest req = new PlanRequest();
        TaskDto n = new TaskDto();
        n.setId("n1");
        n.setType("micro");
        n.setDurationMin(8);
        n.setScheduled(false);
        req.setTasks(List.of(n));

        PlanResponse resp = service().plan(req);
        assertThat(resp.getSource()).isEqualTo("fallback");
        assertThat(resp.getSlots()).hasSize(1);
        assertThat(resp.getSlots().get(0).getId()).isEqualTo("n1");
        assertThat(resp.getSlots().get(0).getStartAt()).isEqualTo("08:00");
    }

    @Test
    void validDeepSeekUsed() throws Exception {
        when(deepSeekClient.hasApiKey()).thenReturn(true);
        when(deepSeekClient.complete(anyString(), anyString()))
                .thenReturn("[{\"id\":\"n1\",\"startAt\":\"10:00\",\"endAt\":\"10:08\"}]");

        PlanRequest req = new PlanRequest();
        TaskDto n = new TaskDto();
        n.setId("n1");
        n.setType("micro");
        n.setDurationMin(8);
        n.setScheduled(false);
        req.setTasks(List.of(n));

        PlanResponse resp = service().plan(req);
        assertThat(resp.getSource()).isEqualTo("deepseek");
        assertThat(resp.getSlots().get(0).getStartAt()).isEqualTo("10:00");
    }
}
