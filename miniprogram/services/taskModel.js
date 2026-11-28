function uid() {
  return `t_${Date.now()}_${Math.floor(Math.random() * 10000)}`
}

function createTask({ title, type, durationMin }) {
  const isMicro = type === 'micro'
  const dur = Number(durationMin)
  return {
    id: uid(),
    title: String(title || '').trim(),
    type: isMicro ? 'micro' : 'block',
    durationMin: Number.isFinite(dur) && dur > 0 ? dur : isMicro ? 8 : 30,
    scheduled: false,
    startAt: null,
    endAt: null,
    status: 'todo',
    remainingSec: null
  }
}

module.exports = { createTask }
