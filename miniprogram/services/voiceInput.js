// 同声传译插件暂未接入。入口保留，录音保持关闭。
const VOICE_ENABLED = false

function isVoiceEnabled() {
  return VOICE_ENABLED
}

function getManager() {
  return null
}

function ensureRecordAuth() {
  return Promise.resolve({ ok: false, reason: 'disabled' })
}

module.exports = { isVoiceEnabled, getManager, ensureRecordAuth }
