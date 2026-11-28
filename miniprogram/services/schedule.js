const { DAY_START_MIN, minutesToHHmm, hhmmToMinutes } = require('../utils/time')

function packFromEight(tasks) {
  let cursor = DAY_START_MIN
  return tasks.map((t) => {
    const start = cursor
    const end = cursor + Number(t.durationMin)
    cursor = end
    return {
      id: t.id,
      startAt: minutesToHHmm(start),
      endAt: minutesToHHmm(end)
    }
  })
}

function applyPackToTasks(tasks) {
  const slots = packFromEight(tasks)
  const byId = {}
  slots.forEach((s) => {
    byId[s.id] = s
  })
  return tasks.map((t) => ({
    ...t,
    startAt: byId[t.id].startAt,
    endAt: byId[t.id].endAt,
    scheduled: true
  }))
}

function reorderByIds(tasks, orderedIds) {
  const map = {}
  tasks.forEach((t) => {
    map[t.id] = t
  })
  const ordered = orderedIds.map((id) => map[id]).filter(Boolean)
  const missing = tasks.filter((t) => !orderedIds.includes(t.id))
  return applyPackToTasks([...ordered, ...missing])
}

function removeAndRepack(tasks, id) {
  return applyPackToTasks(tasks.filter((t) => t.id !== id))
}

function maxScheduledEndMin(tasks) {
  let max = DAY_START_MIN
  tasks.forEach((t) => {
    if (t.scheduled && t.endAt) {
      max = Math.max(max, hhmmToMinutes(t.endAt))
    }
  })
  return max
}

module.exports = {
  packFromEight,
  applyPackToTasks,
  reorderByIds,
  removeAndRepack,
  maxScheduledEndMin
}
