const { hhmmToMinutes, durationBetween } = require('../utils/time')

function isWorkEvent(event) {
  return !!event && !event.fixed && (event.kind === 'A' || event.kind === 'B' || event.kind === 'C')
}

function hasClock(event) {
  return !!(event && event.startAt && event.endAt)
}

function overlaps(a, b) {
  if (!hasClock(a) || !hasClock(b)) return false
  return hhmmToMinutes(a.startAt) < hhmmToMinutes(b.endAt) && hhmmToMinutes(b.startAt) < hhmmToMinutes(a.endAt)
}

function validateEvent(input) {
  const title = String(input.title || '').trim()
  if (!title) return '请填写要记录的事'
  if (!['A', 'B', 'C', 'rest'].includes(input.kind)) return '请选择事件类型'

  if (input.kind === 'A' || input.kind === 'rest') {
    if (!input.startAt || !input.endAt) return '这类事件需要时间，补一下几点到几点'
    if (durationBetween(input.startAt, input.endAt) <= 0) return '结束时间需要晚于开始时间'
  }

  if (input.kind === 'B') {
    if (!input.ddl) return '给个期限才能帮你算够不够'
    const sessionMin = Number(input.sessionMin)
    if (!Number.isFinite(sessionMin) || sessionMin <= 0) return '请填写单次投入时长'
  }

  if (input.kind === 'C') {
    const durationMin = Number(input.durationMin)
    if (!Number.isFinite(durationMin)) return '请填写空档分钟数'
    if (durationMin < 3) return '空档太短，建议直接休息'
    if (durationMin > 15) return '超过 15 分钟，建议按 A 类或 B 类记录'
  }

  return ''
}

function findOverlap(events, candidate) {
  if (!hasClock(candidate)) return null
  return (
    events.find(
      (event) =>
        event.id !== candidate.id &&
        event.date === candidate.date &&
        event.kind !== 'C' &&
        overlaps(event, candidate)
    ) || null
  )
}

function groupTimeline(events, date) {
  const day = events.filter((event) => event.date === date)
  const axis = day
    .filter((event) => event.kind !== 'C' && hasClock(event) && (event.kind !== 'B' || event.placed))
    .slice()
    .sort((a, b) => hhmmToMinutes(a.startAt) - hhmmToMinutes(b.startAt))
  const pending = day.filter((event) => event.kind === 'B' && !event.placed)
  const shorts = day.filter((event) => event.kind === 'C')
  return { axis, pending, shorts }
}

function dayStats(events, date) {
  const work = events.filter((event) => event.date === date && isWorkEvent(event))
  const done = work.filter((event) => event.done)
  const focusMin = done
    .filter((event) => event.kind === 'B')
    .reduce((sum, event) => sum + (Number(event.sessionMin) || 0), 0)
  return {
    doneCount: done.length,
    focusHours: Math.round((focusMin / 60) * 10) / 10,
    rate: work.length ? Math.round((done.length / work.length) * 100) : 0
  }
}

function kindLabel(event) {
  if (event.fixed) return '占用'
  if (event.kind === 'A') return '定时'
  if (event.kind === 'B') return event.placed ? '已定' : '择时'
  if (event.kind === 'C') return '短时'
  return '休息'
}

module.exports = {
  isWorkEvent,
  hasClock,
  overlaps,
  validateEvent,
  findOverlap,
  groupTimeline,
  dayStats,
  kindLabel
}
