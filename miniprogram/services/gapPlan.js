const LIBRARY = [
  { title: '整理上一段要点', minutes: 2 },
  { title: '回一条消息', minutes: 3 },
  { title: '记一条笔记', minutes: 3 },
  { title: '起身活动', minutes: 2 }
]

function buildMicroTasks(durationMin) {
  const budget = Math.max(1, Number(durationMin) - 1)
  const tasks = []
  let used = 0
  LIBRARY.forEach((item, index) => {
    if (used + item.minutes > budget) return
    tasks.push({
      id: `m_${index + 1}`,
      title: item.title,
      minutes: item.minutes,
      done: false
    })
    used += item.minutes
  })
  if (!tasks.length) {
    tasks.push({
      id: 'm_1',
      title: '记一条笔记',
      minutes: Math.min(2, budget),
      done: false
    })
  }
  return tasks
}

function remainingSec(session, now = Date.now()) {
  if (!session || !session.startedAt) return 0
  const total = Number(session.durationMin) * 60
  const elapsed = Math.floor((now - session.startedAt) / 1000)
  return Math.max(0, total - elapsed)
}

function formatClock(sec) {
  const safe = Math.max(0, Math.floor(sec || 0))
  const m = Math.floor(safe / 60)
  const r = safe % 60
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`
}

module.exports = { LIBRARY, buildMicroTasks, remainingSec, formatClock }
