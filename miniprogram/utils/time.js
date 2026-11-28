const DAY_START_MIN = 8 * 60

function minutesToHHmm(totalMin) {
  const h = Math.floor(totalMin / 60)
  const m = totalMin % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

function hhmmToMinutes(hhmm) {
  const [h, m] = hhmm.split(':').map(Number)
  return h * 60 + m
}

module.exports = {
  DAY_START_MIN,
  minutesToHHmm,
  hhmmToMinutes
}
