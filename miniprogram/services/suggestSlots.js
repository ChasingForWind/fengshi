const { DAY_START_MIN, DAY_END_MIN, hhmmToMinutes, minutesToHHmm } = require('../utils/time')

const BUFFER_MIN = 10

function occupiedRanges(events, date) {
  return events
    .filter((event) => event.date === date && event.kind !== 'C' && event.startAt && event.endAt)
    .map((event) => ({
      start: hhmmToMinutes(event.startAt),
      end: hhmmToMinutes(event.endAt)
    }))
}

function findSlot(occupied, need) {
  const blocks = occupied
    .map((item) => ({ start: item.start - BUFFER_MIN, end: item.end + BUFFER_MIN }))
    .sort((a, b) => a.start - b.start)
  let cursor = DAY_START_MIN
  for (const block of blocks) {
    const gapEnd = Math.min(block.start, DAY_END_MIN)
    if (gapEnd - cursor >= need) {
      return { start: cursor, end: cursor + need }
    }
    cursor = Math.max(cursor, block.end)
    if (cursor >= DAY_END_MIN) return null
  }
  if (DAY_END_MIN - cursor >= need) {
    return { start: cursor, end: cursor + need }
  }
  return null
}

function suggestSlots(events, date) {
  const pending = events
    .filter(
      (event) =>
        event.date === date &&
        event.kind === 'B' &&
        !event.placed &&
        event.suggestIgnoredOn !== date
    )
    .slice()
    .sort((a, b) => String(a.ddl || '9999-99-99').localeCompare(String(b.ddl || '9999-99-99')))

  const occupied = occupiedRanges(events, date)
  const suggestions = []
  const failed = []
  const windowMin = DAY_END_MIN - DAY_START_MIN

  pending.forEach((event) => {
    const need = Number(event.sessionMin) || 0
    if (need <= 0 || need > windowMin) {
      failed.push({ id: event.id, title: event.title, reason: '时长不足' })
      return
    }
    const slot = findSlot(occupied, need)
    if (!slot) {
      failed.push({ id: event.id, title: event.title, reason: '无合适空档' })
      return
    }
    occupied.push(slot)
    suggestions.push({
      id: event.id,
      title: event.title,
      startAt: minutesToHHmm(slot.start),
      endAt: minutesToHHmm(slot.end),
      reason: '这段时间没有已定安排'
    })
  })

  return { suggestions, failed }
}

module.exports = { BUFFER_MIN, suggestSlots, findSlot }
