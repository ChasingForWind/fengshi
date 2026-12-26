const { addDays, minutesToHHmm, todayStr } = require('../utils/time')

const CN_NUM = {
  零: 0,
  一: 1,
  二: 2,
  两: 2,
  三: 3,
  四: 4,
  五: 5,
  六: 6,
  七: 7,
  八: 8,
  九: 9,
  十: 10
}

const WEEKDAY = {
  日: 0,
  天: 0,
  一: 1,
  二: 2,
  三: 3,
  四: 4,
  五: 5,
  六: 6
}

function toNumber(raw) {
  const text = String(raw || '').trim()
  if (!text) return null
  if (/^\d+$/.test(text)) return Number(text)
  if (text === '十') return 10
  if (text.startsWith('十')) return 10 + (CN_NUM[text.slice(1)] || 0)
  if (text.endsWith('十')) return (CN_NUM[text[0]] || 0) * 10
  const ten = text.indexOf('十')
  if (ten > 0) return (CN_NUM[text[0]] || 0) * 10 + (CN_NUM[text.slice(ten + 1)] || 0)
  return CN_NUM[text] == null ? null : CN_NUM[text]
}

function applyPeriod(hour, period) {
  if (hour == null) return null
  if ((period === '下午' || period === '晚上') && hour < 12) return hour + 12
  if (period === '中午' && hour < 11) return hour + 12
  if (period === '凌晨' && hour === 12) return 0
  return hour
}

function parseClockToken(period, hourRaw, minuteRaw) {
  let hour = toNumber(hourRaw)
  if (hour == null || hour > 23) return null
  hour = applyPeriod(hour, period)
  let minute = 0
  if (minuteRaw === '半') minute = 30
  else if (minuteRaw) {
    minute = toNumber(minuteRaw)
    if (minute == null || minute > 59) return null
  }
  if (hour > 23) return null
  return minutesToHHmm(hour * 60 + minute)
}

function findTimes(text) {
  const re = /(上午|下午|晚上|中午|凌晨)?\s*(\d{1,2}|[零一二两三四五六七八九十]+)\s*[点时:：]\s*(\d{1,2}|半|[零一二三四五六七八九十]+)?\s*分?/g
  const found = []
  let match
  while ((match = re.exec(text))) {
    const clock = parseClockToken(match[1], match[2], match[3])
    if (clock) found.push(clock)
  }
  return found
}

function findDurationMin(text) {
  if (/半\s*小时/.test(text)) return 30
  const hour = text.match(/(\d+|[零一二两三四五六七八九十]+)\s*个?\s*小时/)
  if (hour) {
    const n = toNumber(hour[1])
    if (n) return n * 60
  }
  const minute = text.match(/(\d+|[零一二两三四五六七八九十]+)\s*分钟/)
  if (minute) return toNumber(minute[1])
  if (/一会儿|一会|片刻/.test(text)) return 10
  return null
}

function mondayOf(dateStr) {
  const date = new Date(dateStr.replace(/-/g, '/'))
  const day = date.getDay()
  const delta = day === 0 ? -6 : 1 - day
  return addDays(dateStr, delta)
}

function weekdayDate(baseDate, weekday, nextWeek) {
  const monday = mondayOf(baseDate)
  const offset = weekday === 0 ? 6 : weekday - 1
  const thisWeek = addDays(monday, offset)
  if (nextWeek) return addDays(thisWeek, 7)
  if (thisWeek < baseDate) return addDays(thisWeek, 7)
  return thisWeek
}

function findDdl(text, baseDate) {
  if (/今天/.test(text) && /前|截止|之前/.test(text)) return baseDate
  if (/明天/.test(text)) return addDays(baseDate, 1)
  if (/后天/.test(text)) return addDays(baseDate, 2)
  if (/月底|月末/.test(text)) {
    const [y, m] = baseDate.split('-').map(Number)
    const last = new Date(y, m, 0).getDate()
    return `${y}-${String(m).padStart(2, '0')}-${String(last).padStart(2, '0')}`
  }
  const week = text.match(/(下)?(?:周|星期)([日天一二三四五六])/)
  if (week) return weekdayDate(baseDate, WEEKDAY[week[2]], !!week[1])
  return null
}

function cleanTitle(text) {
  return String(text || '')
    .replace(/[，。,.!！？?]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function parseUtterance(raw, baseDate = todayStr()) {
  const text = cleanTitle(raw)
  const result = {
    title: text,
    kind: 'B',
    confident: false,
    startAt: '',
    endAt: '',
    ddl: '',
    sessionMin: '',
    durationMin: '',
    fixed: false
  }
  if (!text) return result

  const times = findTimes(text)
  const durationMin = findDurationMin(text)
  const ddl = findDdl(text, baseDate)
  const rest = /午休|午饭|晚饭|早餐|吃饭|休息|躺一会|睡一会|睡觉/.test(text)
  const fixed = /开会|会议|周会|上课|课程|约会/.test(text)
  const gapLike = /空档|有空|等一下|等图|一会儿|一会/.test(text)

  if (rest) {
    result.kind = 'rest'
    result.confident = true
    result.startAt = times[0] || '12:00'
    result.endAt = times[1] || minutesToHHmm(Math.min(22 * 60, (times[0] ? toMinutes(times[0]) : 12 * 60) + (durationMin || 60)))
    return result
  }

  if (times.length) {
    result.kind = 'A'
    result.confident = true
    result.startAt = times[0]
    result.endAt = times[1] || minutesToHHmm(Math.min(23 * 60 + 59, toMinutes(times[0]) + (durationMin || 60)))
    result.fixed = fixed
    result.ddl = ddl || ''
    return result
  }

  if ((durationMin != null && durationMin <= 15) || (gapLike && (durationMin == null || durationMin <= 15))) {
    result.kind = 'C'
    result.confident = true
    result.durationMin = String(durationMin || 10)
    result.ddl = ddl || ''
    return result
  }

  result.kind = 'B'
  result.confident = !!ddl
  result.ddl = ddl || ''
  result.sessionMin = durationMin ? String(durationMin) : '60'
  return result
}

function toMinutes(hhmm) {
  const [h, m] = String(hhmm).split(':').map(Number)
  return h * 60 + m
}

module.exports = { parseUtterance, toNumber }
