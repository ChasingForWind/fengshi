const { parseUtterance } = require('../miniprogram/services/parseUtterance')
const { isVoiceEnabled, getManager } = require('../miniprogram/services/voiceInput')

function assert(cond, message) {
  if (!cond) throw new Error(message)
}

const day = '2026-12-26'

const meeting = parseUtterance('下午三点开会', day)
assert(meeting.kind === 'A', 'meeting should be A')
assert(meeting.startAt === '15:00', 'meeting starts at 15:00')
assert(meeting.endAt === '16:00', 'meeting defaults to one hour')
assert(meeting.fixed === true, 'meeting is fixed occupancy')

const plan = parseUtterance('九点到十一点写方案', day)
assert(plan.kind === 'A' && plan.startAt === '09:00' && plan.endAt === '11:00', 'explicit range stays A')

const portfolio = parseUtterance('周五前交作品集', day)
assert(portfolio.kind === 'B', 'deadline without clock is B')
assert(portfolio.ddl === '2027-01-01', 'Friday deadline rolls to next Friday')

const gap = parseUtterance('等图八分钟回消息', day)
assert(gap.kind === 'C' && gap.durationMin === '8', 'short duration is C')

const rest = parseUtterance('午休', day)
assert(rest.kind === 'rest' && rest.startAt === '12:00' && rest.endAt === '13:00', 'lunch rest gets a default slot')

const unsure = parseUtterance('整理一下思路', day)
assert(unsure.kind === 'B' && unsure.confident === false, 'unclear sentence defaults to B')

assert(isVoiceEnabled() === false, 'voice stays closed until the plugin is added')
assert(getManager() === null, 'microphone manager stays unavailable')

console.log('voice parse checks passed')
