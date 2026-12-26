const DAY_START_MIN = 8 * 60
const DAY_END_MIN = 22 * 60

function minutesToHHmm(totalMin) {
  const h = Math.floor(totalMin / 60)
  const m = totalMin % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

function hhmmToMinutes(hhmm) {
  const [h, m] = String(hhmm || '00:00').split(':').map(Number)
  return h * 60 + m
}

function pad(n) {
  return String(n).padStart(2, '0')
}

function todayStr(date = new Date()) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

function parseDate(dateStr) {
  const [y, m, d] = String(dateStr).split('-').map(Number)
  return new Date(y, m - 1, d)
}

function addDays(dateStr, delta) {
  const date = parseDate(dateStr)
  date.setDate(date.getDate() + delta)
  return todayStr(date)
}

function weekdayLabel(dateStr) {
  return ['日', '一', '二', '三', '四', '五', '六'][parseDate(dateStr).getDay()]
}

function formatDateLabel(dateStr) {
  const date = parseDate(dateStr)
  return `${date.getMonth() + 1}月${date.getDate()}日 周${weekdayLabel(dateStr)}`
}

function durationBetween(startAt, endAt) {
  return hhmmToMinutes(endAt) - hhmmToMinutes(startAt)
}

module.exports = {
  DAY_START_MIN,
  DAY_END_MIN,
  minutesToHHmm,
  hhmmToMinutes,
  todayStr,
  addDays,
  weekdayLabel,
  formatDateLabel,
  durationBetween
}
