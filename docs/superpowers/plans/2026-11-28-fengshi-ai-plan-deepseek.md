# 缝时 AI 规划（DeepSeek + Java）Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 小程序一点「AI 规划」即经自有 Java 服务调用 DeepSeek，按「大块后均分微任务」为新增任务写入绝对起止时间并直接更新时间轴；失败不改原轴，校验失败时规则兜底。

**Architecture:** Spring Boot 提供 `POST /api/v1/plan`；组装 prompt 调 DeepSeek Chat Completions；解析 JSON slots 并校验；不合法则 `RulePlanner` 兜底。小程序去掉本地 mock，改为 `wx.request` 调该接口后 `applyAiSlots`。V0 无登录、不落库任务。

**Tech Stack:** Java 17、Spring Boot 3.x、Java HttpClient 或 WebClient 调 DeepSeek、JUnit 5；微信小程序端改 `aiPlanner.js` + `config.js`。

**Spec:** `docs/superpowers/specs/2026-11-28-fengshi-mvp-v0-design.md`（§6）

## Global Constraints

- DeepSeek Key 仅服务端；小程序禁止直连 DeepSeek
- 只返回新增任务 slots；已排任务时段不得被覆盖
- 排布：大块后均分微任务；一点直接改轴；失败不改轴
- V0 无登录、无用户任务表
- 日志：业务路径 `log.info`；异常 `log.error`（勿用 warn/debug）
- 安静产品文案：成功「已为新增任务更新时段」；失败「规划失败，请重试」

## Review Focus

- DeepSeek 返回缺 id / 时长与起止不一致 → 必须走规则兜底，仍 200 出合法 slots
- 请求里没有任何新增任务 → 400，小程序 Toast，不改本地
- DeepSeek 超时/401 → 规则兜底或 502+明确错误（实现选：优先兜底成功返回，并 `log.error` 记录上游失败）
- 已排任务出现在模型输出中 → 服务端丢弃这些 id，不得写回
- 小程序未配置 `AI_BASE_URL` → Toast 提示配置，不静默成功

## File Structure

```
缝时-demo/
  server/                          # 新建 Java 工程
    pom.xml
    src/main/java/com/fengshi/plan/
      FengshiPlanApplication.java
      web/PlanController.java
      web/dto/PlanRequest.java
      web/dto/PlanResponse.java
      web/dto/TaskDto.java
      web/dto/SlotDto.java
      service/PlanService.java
      deepseek/DeepSeekClient.java
      deepseek/DeepSeekProperties.java
      rule/RulePlanner.java
      rule/ScheduleMath.java
    src/main/resources/application.yml
    src/test/java/.../RulePlannerTest.java
    src/test/java/.../PlanServiceTest.java
  miniprogram/
    config.js                      # AI_BASE_URL
    services/aiPlanner.js          # 改走 HTTP
    pages/home/home.js             # Toast 文案
  docs/superpowers/specs/2026-11-28-fengshi-mvp-v0-design.md
```

**HTTP 契约：**

```http
POST /api/v1/plan
Content-Type: application/json

{
  "tasks": [
    { "id": "t1", "title": "写文档", "type": "block", "durationMin": 60, "scheduled": true, "startAt": "08:00", "endAt": "09:00" },
    { "id": "t2", "title": "回消息", "type": "micro", "durationMin": 8, "scheduled": false, "startAt": null, "endAt": null }
  ]
}

200:
{ "slots": [ { "id": "t2", "startAt": "09:00", "endAt": "09:08" } ], "source": "deepseek" | "fallback" }
```

`type` 取值：`block` | `micro`。时间格式 `HH:mm`。日锚：若无已排，从 `08:00` 起。

---

### Task 1: Spring Boot 骨架 + ScheduleMath + RulePlanner

**Files:**
- Create: `server/pom.xml`, `FengshiPlanApplication.java`, `ScheduleMath.java`, `RulePlanner.java`, `RulePlannerTest.java`, `application.yml`（占位）
- Test: `src/test/java/com/fengshi/plan/rule/RulePlannerTest.java`

**Interfaces:**
- Produces:
  - `ScheduleMath.packFrom(int startMin, List<{id,durationMin}>) -> List<SlotDto>`
  - `RulePlanner.plan(List<TaskDto> all) -> List<SlotDto>` — 仅对 `scheduled==false` 产出 slots；模式：按已有顺序取新增中的 blocks，将新增 micros **均分**到各大块后；无 block 则 micros 顺序接在 `max(已排 end, 08:00)` 之后；有已排则 cursor 从已排最大 end 开始

- [ ] **Step 1: 写失败测试** — 1 个已排 block 08:00-09:00；新增 1 block + 3 micro → 顺序为 `block, micro, micro, micro`（或 block 后均分：仅 1 个新 block 则 3 个 micro 全在其后）；断言 3 个 micro 紧接在新 block 之后且时长正确

```java
@Test
void distributesMicrosEvenlyAfterEachNewBlock() {
  // 新增: B1, m1, m2, m3 → B1 后挂 m1,m2,m3；接在 09:00 后
  var slots = rulePlanner.plan(tasks);
  assertThat(slots).extracting(SlotDto::id).containsExactly("B1", "m1", "m2", "m3");
  assertThat(slots.get(0).startAt()).isEqualTo("09:00");
}
```

- [ ] **Step 2: 跑测确认失败**

Run: `cd server && mvn -q test -Dtest=RulePlannerTest`  
Expected: FAIL

- [ ] **Step 3: 实现 `ScheduleMath` + `RulePlanner` + 空 Boot 应用可启动**

- [ ] **Step 4: 跑测确认通过**

Run: `mvn -q test -Dtest=RulePlannerTest`  
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add server
git commit -m "feat: add RulePlanner with block-then-even-micros packing"
```

---

### Task 2: DTO + PlanController 契约（先接 RulePlanner）

**Files:**
- Create: `TaskDto`, `SlotDto`, `PlanRequest`, `PlanResponse`, `PlanController`, `PlanService`（暂只调 RulePlanner）
- Test: `PlanController` 的 `@WebMvcTest` 或 `PlanServiceTest`

**Interfaces:**
- Produces: `PlanService.plan(PlanRequest) -> PlanResponse`
- `POST /api/v1/plan`；无新增 → `400` body `{ "message": "没有新增任务" }`
- CORS：允许本地与微信开发者工具来源（`*` 可接受于 V0 本机调试）

- [ ] **Step 1: 写失败测试** — 无新增返回 400；有新增返回 slots 且 `source=fallback`

- [ ] **Step 2: 跑测 FAIL → 实现 Controller/Service → PASS**

- [ ] **Step 3: Commit**

```bash
git add server
git commit -m "feat: expose POST /api/v1/plan with rule planner"
```

---

### Task 3: DeepSeekClient + 校验 + 失败兜底

**Files:**
- Create: `DeepSeekProperties`, `DeepSeekClient`, 扩展 `PlanService`
- Modify: `application.yml` — `fengshi.deepseek.api-key`, `base-url`（默认 `https://api.deepseek.com`）, `model: deepseek-chat`
- Test: `PlanServiceTest`（mock `DeepSeekClient`）

**Interfaces:**
- Produces:
  - `DeepSeekClient.complete(String system, String user) -> String` 原始 content
  - `PlanService`：先 DeepSeek；解析 JSON 数组 slots；`validate(slots, request)`（id 必须是新增、end-start==duration、不与已排冲突到明显重叠）；失败则 `RulePlanner` 且 `source=fallback`；成功 `source=deepseek`
- Prompt 必须写明：只输出 JSON；只含新增 id；大块后均分微任务；HH:mm；不要改已排

- [ ] **Step 1: 写测试** — mock 返回缺字段 → `source=fallback` 且 slots 合法；mock 合法 JSON → `source=deepseek`

- [ ] **Step 2: 实现客户端与校验；Key 空时直接 fallback 并 `log.error`**

- [ ] **Step 3: `mvn test` PASS；Commit**

```bash
git add server
git commit -m "feat: DeepSeek plan with validation and rule fallback"
```

---

### Task 4: 小程序改为请求 Java

**Files:**
- Create: `miniprogram/config.js` — `AI_BASE_URL: 'http://127.0.0.1:8080'`
- Modify: `miniprogram/services/aiPlanner.js`, `pages/home/home.js`
- Modify: 开发者工具说明写入 `README.md`（不校验合法域名）

**Interfaces:**
- `planNewTasks(tasks) -> Promise<slots>` 调 `POST ${AI_BASE_URL}/api/v1/plan`，body `{ tasks }`，取 `data.slots`
- 无 `AI_BASE_URL` 或失败：reject；home Toast「规划失败，请重试」；**不** `applyAiSlots`
- 成功：`applyAiSlots` + Toast「已为新增任务更新时段」

- [ ] **Step 1: 改 `aiPlanner.js` 去掉 mock 主路径（可保留文件内注释说明由服务端兜底）**
- [ ] **Step 2: home 成功/失败 Toast 文案对齐**
- [ ] **Step 3: 手动：启动 server → 开发者工具点 AI 规划 → 浏览页时段更新**
- [ ] **Step 4: Commit**

```bash
git add miniprogram README.md
git commit -m "feat: mini program calls Java DeepSeek plan API"
```

---

### Task 5: 联调说明与验收

**Files:**
- Modify: `README.md` — 如何配置 `DEEPSEEK_API_KEY`、启动 `mvn spring-boot:run`、微信开发者工具勾选不校验域名、真机需可访问的局域网 IP

- [ ] **Step 1: 按 spec §10 第 3 条手测：新增只被改；失败断网时仍有 fallback 或明确失败**
- [ ] **Step 2: Commit**

```bash
git add README.md
git commit -m "docs: AI plan DeepSeek Java runbook"
```

---

## Self-Review

- Spec §6.1–6.3 均有 Task 覆盖；均分与兜底有单测
- 小程序与 Java 契约在本计划写死，避免两端猜测字段名
