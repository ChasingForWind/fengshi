# 缝时 MVP Demo V0 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 在微信小程序上交付可交互 Demo：录入大块/微任务 → 默认 08:00 接排或 AI 建议绝对时段（只排新增）→ 浏览删除/拖拽 → 大块与微任务可开始/完成，叠加时大块不停。

**Architecture:** 领域逻辑（任务、排程、AI 适配）放在纯 JS `services/`，用 Node 测试；页面只做展示与事件。本地 `wx.setStorageSync` 持久化。AI 经可配置 HTTP 接口，Demo 内置 mock 以便无钥可跑。

**Tech Stack:** 微信小程序原生（WXML/WXSS/JS）、Node + Vitest（测 services）、可选 `wx.request` 调外部 AI。

**Spec:** `docs/superpowers/specs/2026-11-28-fengshi-mvp-v0-design.md`

## Global Constraints

- 载体：微信小程序；视觉安静淡绿（`#B7D8C4` / `#EAF5EF` / `#6FA887`）
- 无忙闲占用；整天可排；未 AI 时从当天 **08:00** 顺序接排
- AI 输出**绝对起止时间**；**只排新增**；用户拖拽为主规划
- 微任务可独立开始/完成；大块进行中叠加微任务时**大块倒计时不暂停**
- 执行按钮文案为「开始」「完成」（不用「停止」）
- 微任务默认时长 **8** 分钟且可改
- YAGNI：不做空窗语音、伴随属性、账号云同步

## Review Focus

- AI 失败或超时：用户仍可浏览默认/已有排程，并看到可理解错误提示
- 仅微任务的一天：浏览页每条微任务仍有「开始」，可独立完成
- 拖拽后再次「AI 规划」：已在轴上的任务时段不被覆盖，只处理 `scheduled=false` 的新增
- 大块进行中开微任务再完成微任务：大块剩余时间连续减少，不被重置
- 删除轴上中间任务：后续任务时间重算合理，不出现负时长或错乱重叠而不自知

## File Structure

```
缝时-demo/
  package.json                 # vitest
  vitest.config.js
  miniprogram/
    app.js
    app.json
    app.wxss                   # 淡绿主题变量
    utils/time.js              # 分钟↔HH:mm、日锚点 08:00
    services/taskModel.js      # 工厂与校验
    services/schedule.js       # packFromEight、applyAbsoluteSlots、reorder
    services/taskStore.js      # CRUD + storage 适配（Node 测时注入 memory）
    services/aiPlanner.js      # planNewTasks(tasks) → slots；mock + http
    pages/home/                # 三按钮
    pages/browse/              # 时间轴、删除、拖拽、开始
    pages/focus/               # 大块全屏；顶栏微任务；叠加弹层
    components/task-editor/    # 录入弹窗
  tests/
    time.test.js
    schedule.test.js
    taskStore.test.js
    aiPlanner.test.js
  docs/superpowers/specs/2026-11-28-fengshi-mvp-v0-design.md
```

**Task 形状（共享）：**

```js
// services 内约定
{
  id: string,
  title: string,
  type: 'block' | 'micro',
  durationMin: number,
  scheduled: boolean,       // false = 新增未排 / AI 只处理这类
  startAt: string | null,   // 'HH:mm' 本地日
  endAt: string | null,
  status: 'todo' | 'doing' | 'done'
}
```

---

### Task 1: 脚手架 + 时间工具 + 08:00 接排

**Files:**
- Create: `package.json`, `vitest.config.js`, `miniprogram/app.js`, `miniprogram/app.json`, `miniprogram/app.wxss`, `miniprogram/utils/time.js`, `miniprogram/services/schedule.js`, `tests/time.test.js`, `tests/schedule.test.js`
- Test: `tests/time.test.js`, `tests/schedule.test.js`

**Interfaces:**
- Produces:
  - `minutesToHHmm(totalMin: number) -> string`
  - `hhmmToMinutes(hhmm: string) -> number`
  - `packFromEight(tasks: Array<{id, durationMin}>) -> Array<{id, startAt, endAt}>` — 按数组顺序从 08:00 接排
  - `DAY_START_MIN = 8 * 60`

- [ ] **Step 1: 写失败测试** — `packFromEight` 两条任务 60 与 8 分钟 → 第一 `08:00-09:00`，第二 `09:00-09:08`

```js
import { describe, it, expect } from 'vitest'
import { packFromEight } from '../miniprogram/services/schedule.js'

describe('packFromEight', () => {
  it('packs contiguous from 08:00', () => {
    const slots = packFromEight([
      { id: 'a', durationMin: 60 },
      { id: 'b', durationMin: 8 },
    ])
    expect(slots).toEqual([
      { id: 'a', startAt: '08:00', endAt: '09:00' },
      { id: 'b', startAt: '09:00', endAt: '09:08' },
    ])
  })
})
```

- [ ] **Step 2: 跑测确认失败**

Run: `npx vitest run tests/schedule.test.js`  
Expected: FAIL（模块/函数不存在）

- [ ] **Step 3: 实现 `time.js` + `schedule.packFromEight`；初始化小程序 `app.*`（空首页占位即可）与 `package.json` scripts.`test`**

- [ ] **Step 4: 跑测确认通过**

Run: `npx vitest run tests/schedule.test.js tests/time.test.js`  
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add package.json vitest.config.js miniprogram tests
git commit -m "feat: add schedule packFromEight from 08:00"
```

---

### Task 2: taskModel + taskStore（CRUD / 持久化注入）

**Files:**
- Create: `miniprogram/services/taskModel.js`, `miniprogram/services/taskStore.js`, `tests/taskStore.test.js`
- Modify: `miniprogram/services/schedule.js`（若需 `applyPackToTasks`）
- Test: `tests/taskStore.test.js`

**Interfaces:**
- Consumes: `packFromEight`
- Produces:
  - `createTask({ title, type, durationMin }) -> Task` — micro 默认 `durationMin=8`（可被传入覆盖）；`scheduled=false`；`status='todo'`
  - `createTaskStore(storage)` → `{ list(), add(task), update(id, patch), remove(id), replaceAll(tasks), ensureDefaultSchedule() }`
  - `ensureDefaultSchedule()`：凡 `scheduled===false` 的任务，按当前列表顺序对**全部任务**用 `packFromEight` 写回 `startAt/endAt` 并设 `scheduled=true`（首访浏览、从未 AI 时）
  - storage 适配：`{ getItem(key), setItem(key, value) }`；小程序页用 `wx` 包装，测试用 memory

- [ ] **Step 1: 写失败测试** — add 两条未排任务后 `ensureDefaultSchedule()`，断言起止为 08:00 接排；`remove` 后 list 变短

- [ ] **Step 2: 跑测确认失败**

Run: `npx vitest run tests/taskStore.test.js`  
Expected: FAIL

- [ ] **Step 3: 实现 `taskModel.createTask` 与 `createTaskStore`**

- [ ] **Step 4: 跑测确认通过**

Run: `npx vitest run tests/taskStore.test.js`  
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add miniprogram/services tests/taskStore.test.js
git commit -m "feat: add taskStore CRUD and default 08:00 schedule"
```

---

### Task 3: 拖拽重排 + 删除后重排

**Files:**
- Modify: `miniprogram/services/schedule.js`, `miniprogram/services/taskStore.js`
- Test: `tests/schedule.test.js`, `tests/taskStore.test.js`

**Interfaces:**
- Produces:
  - `reorderByIds(tasks: Task[], orderedIds: string[]) -> Task[]` — 新顺序后 **整表** `packFromEight` 并全部 `scheduled=true`（V0 简化：拖拽后从 08:00 重排，避免复杂空隙算法）
  - `removeAndRepack(tasks, id) -> Task[]` — 删除后对剩余同样 `packFromEight`

- [ ] **Step 1: 写失败测试** — 三任务拖拽把最后一条移到第一 → 新第一条 `08:00` 起；删除中间一条 → 第三条上接到第二条结束

- [ ] **Step 2: 跑测确认失败**

Run: `npx vitest run tests/schedule.test.js`  
Expected: FAIL on new cases

- [ ] **Step 3: 实现 `reorderByIds` / `removeAndRepack`，store 暴露 `reorder(orderedIds)` / `remove(id)` 调用之**

- [ ] **Step 4: 跑测确认通过**

Run: `npx vitest run tests/schedule.test.js tests/taskStore.test.js`  
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add miniprogram/services tests
git commit -m "feat: reorder and delete repack from 08:00"
```

---

### Task 4: AI 规划适配（只排新增 + 绝对时间 + mock）

**Files:**
- Create: `miniprogram/services/aiPlanner.js`, `tests/aiPlanner.test.js`
- Modify: `miniprogram/services/taskStore.js`（`applyAiSlots`）
- Test: `tests/aiPlanner.test.js`

**Interfaces:**
- Produces:
  - `planNewTasks({ tasks, requestFn }) -> Promise<Array<{ id, startAt, endAt }>>` — **仅**对 `scheduled===false` 的任务请求建议；已排任务 id 不得出现在返回里被覆盖
  - `mockPlanNewTasks(tasks) -> slots` — 确定性：从「已排任务最大 endAt」之后接排新增，若无已排则从 08:00；供无网 Demo
  - `applyAiSlots(tasks, slots) -> Task[]` — 只 patch slots 里出现的 id：写入 start/end，`scheduled=true`；**其它任务原 start/end 不变**
- AI HTTP：`requestFn({ tasks: newTasks })` 约定返回上述 slots；真实 URL/Key 放 `miniprogram/config.js`（gitignore 示例），缺省走 mock

- [ ] **Step 1: 写失败测试**
  - 已有一条 `scheduled=true` `08:00-09:00`，新增一条 micro → mock 给出 `09:00-09:08`，已排条时段不变
  - `applyAiSlots` 不改未出现在 slots 中的任务

- [ ] **Step 2: 跑测确认失败**

Run: `npx vitest run tests/aiPlanner.test.js`  
Expected: FAIL

- [ ] **Step 3: 实现 mock + `applyAiSlots` + 可选 http 分支（无配置则 mock）**

- [ ] **Step 4: 跑测确认通过**

Run: `npx vitest run tests/aiPlanner.test.js`  
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add miniprogram/services tests/aiPlanner.test.js
git commit -m "feat: AI planner suggests absolute slots for new tasks only"
```

---

### Task 5: 首页三按钮 + 录入弹窗组件

**Files:**
- Create: `miniprogram/pages/home/*`, `miniprogram/components/task-editor/*`
- Modify: `miniprogram/app.json`（注册 page/component）

**Interfaces:**
- Consumes: `createTask`, `taskStore.add`
- Produces: 首页 UI；`task-editor` 提交 `{ title, type, durationMin }`

- [ ] **Step 1: 实现 `task-editor`：类型切换 block/micro；micro 时长默认 8 可编辑；校验 title 非空与 durationMin>0；保存触发 `bind:save`**
- [ ] **Step 2: 实现 `pages/home`：三按钮「任务录入」「AI 规划」「任务浏览」；录入打开 editor；浏览 `wx.navigateTo` browse；AI 调 store+planner（失败 Toast，成功 Toast「已为新增任务生成建议」）**
- [ ] **Step 3: 微信开发者工具手动验收** — 录入大块 60 与微任务改时长为 10，保存后 storage 有两条 `scheduled:false`
- [ ] **Step 4: Commit**

```bash
git add miniprogram/pages/home miniprogram/components/task-editor miniprogram/app.json
git commit -m "feat: home actions and task editor sheet"
```

---

### Task 6: 任务浏览页（删除、拖拽、开始入口）

**Files:**
- Create: `miniprogram/pages/browse/*`
- Modify: `miniprogram/app.json`

**Interfaces:**
- Consumes: `taskStore.list/ensureDefaultSchedule/reorder/remove`；导航 `pages/focus` 带 `id`

- [ ] **Step 1: 进入页 `onShow`：若存在未排任务则 `ensureDefaultSchedule()`；列表展示 start-end、title、type、删除、开始**
- [ ] **Step 2: 删除调 `remove` 并刷新；拖拽用小程序可排序列表（如 `movable-area` 或官方/简易长按换序）→ `reorder(orderedIds)`**
- [ ] **Step 3: 「开始」：`type==='block' | 'micro'` 均可 `navigateTo` focus 并带 id**
- [ ] **Step 4: 手动验收** — 无 AI 时从 08:00 排列；拖拽后时段更新；删除中间项后重排；微任务有开始按钮
- [ ] **Step 5: Commit**

```bash
git add miniprogram/pages/browse
git commit -m "feat: browse timeline with delete drag and start"
```

---

### Task 7: 执行页（大块全屏、微任务独立、叠加不停）

**Files:**
- Create: `miniprogram/pages/focus/*`
- Modify: `miniprogram/services/taskStore.js`（`startTask` / `completeTask` / 可选 `remainingSec`）
- Test: `tests/taskStore.test.js`（完成态与剩余秒数不被叠加重置）

**Interfaces:**
- Produces:
  - `startTask(id)` → status `doing`，记录 `endsAtEpoch` 或 `remainingSec = durationMin*60`
  - `completeTask(id)` → status `done`；若为叠加微任务，不修改进行中 block 的 remaining
  - 页面：block → 全屏淡绿倒计时 + 顶栏未完成 micro「开始」；micro 独立 → 同时可全屏或弹层；叠加 → 弹层 + 底层 block 继续 tick
  - 返回上一页：暂停（冻结 remainingSec）

- [ ] **Step 1: 写失败测试** — block doing 剩余 1000s 时 complete 一条 micro，block remaining 仍为 1000s（或单调不增但不突变回满时长）

- [ ] **Step 2: 跑测 → 实现 store 执行态字段 → 跑通**

- [ ] **Step 3: 实现 focus 页 UI 与 1s timer；完成按钮文案「完成」；叠加弹层**

- [ ] **Step 4: 手动验收 Review Focus 中「叠加不重置」「微任务独立开始」**

- [ ] **Step 5: Commit**

```bash
git add miniprogram/pages/focus miniprogram/services/taskStore.js tests
git commit -m "feat: focus execution with parallel micro overlay"
```

---

### Task 8: 主题收尾 + AI 入口联调 + 验收清单

**Files:**
- Modify: `miniprogram/app.wxss`, `pages/*`, `components/*`（统一淡绿）
- Create: `miniprogram/config.example.js`（AI_URL 说明）
- Modify: `README.md`（如何用开发者工具打开、跑测试、配置 AI）

- [ ] **Step 1: 对齐 spec 验收清单 §10 逐条手动点通并记下缺口**
- [ ] **Step 2: AI 无配置走 mock；有配置走 request；失败不清空已排任务**
- [ ] **Step 3: 全量 `npx vitest run` PASS**
- [ ] **Step 4: Commit**

```bash
git add miniprogram README.md
git commit -m "feat: theme polish and AI config handoff"
```

---

## Self-Review Notes

- Spec §6–8、验收 §10 均有对应 Task；拖拽 V0 明确为整表 08:00 重排（与「用户主导」折中，已在 Task 3 写死，避免空隙引擎）
- AI「只排新增」由 Task 4 测试钉住
- 微任务独立开始在 Task 6/7；叠加不暂停在 Task 7
