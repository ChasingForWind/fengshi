const { todayStr, durationBetween } = require('../utils/time')

const KINDS = ['A', 'B', 'C', 'rest']

function uid() {
  return `e_${Date.now()}_${Math.floor(Math.random() * 10000)}`
}

function createEvent(input = {}) {
  const kind = KINDS.includes(input.kind) ? input.kind : 'B'
  const startAt = input.startAt || null
  const endAt = input.endAt || null
  let durationMin = input.durationMin == null || input.durationMin === '' ? null : Number(input.durationMin)
  if ((kind === 'A' || kind === 'rest') && startAt && endAt) {
    durationMin = durationBetween(startAt, endAt)
  }
  const sessionMin = input.sessionMin == null || input.sessionMin === '' ? null : Number(input.sessionMin)
  const placed = kind === 'B' ? !!input.placed && !!startAt && !!endAt : !!(startAt && endAt)

  return {
    id: input.id || uid(),
    title: String(input.title || '').trim(),
    kind,
    date: input.date || todayStr(),
    startAt,
    endAt,
    ddl: input.ddl || null,
    durationMin: Number.isFinite(durationMin) ? durationMin : null,
    sessionMin: Number.isFinite(sessionMin) ? sessionMin : null,
    fixed: kind === 'A' ? !!input.fixed : false,
    done: !!input.done,
    placed,
    suggestIgnoredOn: input.suggestIgnoredOn || null,
    gapStatus: kind === 'C' ? input.gapStatus || 'pending' : null
  }
}

module.exports = { KINDS, createEvent }
