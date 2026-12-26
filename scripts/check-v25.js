const { createMemoryStorage } = require('../miniprogram/services/storage')
const { createEvent } = require('../miniprogram/services/eventModel')
const { createEventStore, EVENTS_KEY } = require('../miniprogram/services/eventStore')
const { validateEvent, findOverlap, groupTimeline, dayStats } = require('../miniprogram/services/eventRules')
const { suggestSlots } = require('../miniprogram/services/suggestSlots')
const { buildMicroTasks } = require('../miniprogram/services/gapPlan')

function assert(cond, message) {
  if (!cond) throw new Error(message)
}

const storage = createMemoryStorage({
  fengshi_tasks_v0: [{ id: 'old', title: '旧任务' }]
})
const store = createEventStore(storage)

assert(store.list().length === 0, 'new store should ignore old demo key')

const day = '2026-12-26'
const meeting = createEvent({
  title: '周会',
  kind: 'A',
  date: day,
  startAt: '10:30',
  endAt: '11:30',
  fixed: true
})
const rest = createEvent({
  title: '午休',
  kind: 'rest',
  date: day,
  startAt: '12:00',
  endAt: '13:00'
})
const portfolio = createEvent({
  title: '作品集',
  kind: 'B',
  date: day,
  ddl: '2026-12-28',
  sessionMin: 120
})
const gap = createEvent({
  title: '回消息',
  kind: 'C',
  date: day,
  durationMin: 8
})

assert(validateEvent(meeting) === '', 'A event should validate')
assert(validateEvent({ title: '短', kind: 'C', durationMin: 20 }) !== '', 'C over 15 should fail')
assert(validateEvent({ title: '作品集', kind: 'B', sessionMin: 60 }) !== '', 'B without ddl should fail')

store.add(meeting)
store.add(rest)
store.add(portfolio)
store.add(gap)

const overlap = findOverlap(store.list(), createEvent({
  title: '写方案',
  kind: 'A',
  date: day,
  startAt: '11:00',
  endAt: '12:00'
}))
assert(overlap && overlap.title === '周会', 'overlap should find the meeting')

let grouped = groupTimeline(store.list(), day)
assert(grouped.axis.length === 2, 'axis should contain timed A and rest')
assert(grouped.pending.length === 1 && grouped.pending[0].title === '作品集', 'unplaced B stays pending')
assert(grouped.shorts.length === 1, 'C stays off the main axis')

const suggested = suggestSlots(store.list(), day)
assert(suggested.suggestions.length === 1, 'B should get one suggestion')
const slot = suggested.suggestions[0]
assert(slot.startAt && slot.endAt, 'suggestion needs a clock range')
const start = slot.startAt
assert(start < '10:20' || start >= '11:40', 'suggestion should keep buffer around the meeting')

store.update(portfolio.id, {
  startAt: slot.startAt,
  endAt: slot.endAt,
  placed: true,
  durationMin: 120
})
grouped = groupTimeline(store.list(), day)
assert(grouped.pending.length === 0, 'adopted B leaves pending')
assert(grouped.axis.some((event) => event.id === portfolio.id), 'adopted B joins the axis')

store.toggleDone(portfolio.id)
store.toggleDone(meeting.id)
const stats = dayStats(store.list(), day)
assert(stats.doneCount === 1, 'fixed occupancy is excluded from completed count')
assert(stats.focusHours === 2, 'focus hours come from completed B session')
assert(stats.rate === 50, 'rate uses work events only')

const tasks = buildMicroTasks(8)
const total = tasks.reduce((sum, task) => sum + task.minutes, 0)
assert(total <= 7, 'micro tasks leave a one minute buffer')

store.saveSettings({ remindOn: false, preferVoice: false })
assert(store.getSettings().remindOn === false, 'settings persist')

assert(storage.getItem(EVENTS_KEY).length === 4, 'events stored under the new key')
assert(storage.getItem('fengshi_tasks_v0')[0].id === 'old', 'old key remains untouched')

console.log('v25 checks passed')
