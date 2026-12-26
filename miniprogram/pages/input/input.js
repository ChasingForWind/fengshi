const { createEvent } = require('../../services/eventModel')
const { validateEvent, findOverlap } = require('../../services/eventRules')
const { parseUtterance } = require('../../services/parseUtterance')
const { getManager, ensureRecordAuth } = require('../../services/voiceInput')
const { todayStr, formatDateLabel } = require('../../utils/time')

function getStore() {
  return getApp().globalData.store
}

const KIND_OPTIONS = [
  { kind: 'A', label: '定时' },
  { kind: 'B', label: '择时' },
  { kind: 'C', label: '短时' },
  { kind: 'rest', label: '休息' }
]

Page({
  data: {
    date: '',
    dateLabel: '',
    kinds: KIND_OPTIONS,
    mode: 'voice',
    recording: false,
    preview: '',
    form: {
      title: '',
      kind: 'B',
      startAt: '09:00',
      endAt: '10:00',
      ddl: '',
      sessionMin: '60',
      durationMin: '8',
      fixed: false
    }
  },

  onLoad() {
    this.initVoice()
  },

  onShow() {
    const date = this.data.date || todayStr()
    const settings = getStore().getSettings()
    this.setData({
      date,
      dateLabel: formatDateLabel(date),
      mode: this.data.form.title ? this.data.mode : settings.preferVoice ? 'voice' : 'type',
      'form.ddl': this.data.form.ddl || date
    })
  },

  onHide() {
    if (this.data.recording && this.manager) this.manager.stop()
  },

  initVoice() {
    const manager = getManager()
    this.manager = manager
    if (!manager) return
    manager.onStart = () => {
      this.setData({ recording: true })
    }
    manager.onStop = (res) => {
      this.setData({ recording: false })
      const text = String((res && res.result) || '').trim()
      if (!text) {
        wx.showToast({ title: '没听清，再说一次或直接打字', icon: 'none' })
        return
      }
      this.applyText(text)
    }
    manager.onError = () => {
      this.setData({ recording: false })
      wx.showToast({ title: '识别失败，请改用打字', icon: 'none' })
    }
  },

  applyText(text) {
    const parsed = parseUtterance(text, this.data.date || todayStr())
    const patch = {
      'form.title': parsed.title,
      'form.kind': parsed.kind,
      'form.fixed': parsed.fixed,
      preview: parsed.confident ? `判定为${labelOf(parsed.kind)}，可再改` : '没判断准，先按择时，请确认类型'
    }
    if (parsed.startAt) patch['form.startAt'] = parsed.startAt
    if (parsed.endAt) patch['form.endAt'] = parsed.endAt
    if (parsed.ddl) patch['form.ddl'] = parsed.ddl
    if (parsed.sessionMin) patch['form.sessionMin'] = parsed.sessionMin
    if (parsed.durationMin) patch['form.durationMin'] = parsed.durationMin
    this.setData(patch)
  },

  onMode(e) {
    const mode = e.currentTarget.dataset.mode
    if (this.data.recording && this.manager) this.manager.stop()
    this.setData({ mode, recording: false })
  },

  async onVoiceStart() {
    if (this.data.mode !== 'voice' || this.data.recording) return
    if (!this.manager) {
      wx.showToast({ title: '语音插件不可用，请改用打字', icon: 'none' })
      this.setData({ mode: 'type' })
      return
    }
    const auth = await ensureRecordAuth()
    if (!auth.ok) {
      this.deniedOnce = true
      this.setData({ mode: 'type' })
      wx.showToast({ title: '未获得麦克风权限，已切换到打字', icon: 'none' })
      return
    }
    this.manager.start({ duration: 30000, lang: 'zh_CN' })
  },

  onVoiceEnd() {
    if (this.data.recording && this.manager) this.manager.stop()
  },

  onTitle(e) {
    this.setData({ 'form.title': e.detail.value, preview: '' })
  },

  onParseTyped() {
    const text = String(this.data.form.title || '').trim()
    if (!text) {
      wx.showToast({ title: '请先输入一句话', icon: 'none' })
      return
    }
    this.applyText(text)
  },

  onKind(e) {
    this.setData({ 'form.kind': e.currentTarget.dataset.kind, preview: '' })
  },

  onDate(e) {
    const date = e.detail.value
    this.setData({
      date,
      dateLabel: formatDateLabel(date)
    })
  },

  onStart(e) {
    this.setData({ 'form.startAt': e.detail.value })
  },

  onEnd(e) {
    this.setData({ 'form.endAt': e.detail.value })
  },

  onDdl(e) {
    this.setData({ 'form.ddl': e.detail.value })
  },

  onSession(e) {
    this.setData({ 'form.sessionMin': e.detail.value })
  },

  onDuration(e) {
    this.setData({ 'form.durationMin': e.detail.value })
  },

  onFixed() {
    this.setData({ 'form.fixed': !this.data.form.fixed })
  },

  onSave() {
    const form = this.data.form
    const draft = {
      title: form.title,
      kind: form.kind,
      date: this.data.date,
      startAt: form.kind === 'A' || form.kind === 'rest' ? form.startAt : null,
      endAt: form.kind === 'A' || form.kind === 'rest' ? form.endAt : null,
      ddl: form.kind === 'B' ? form.ddl : null,
      sessionMin: form.kind === 'B' ? form.sessionMin : null,
      durationMin: form.kind === 'C' ? form.durationMin : null,
      fixed: form.kind === 'A' ? form.fixed : false
    }
    const error = validateEvent(draft)
    if (error) {
      wx.showToast({ title: error, icon: 'none' })
      return
    }

    const event = createEvent(draft)
    const store = getStore()
    const overlap = findOverlap(store.list(), event)
    store.add(event)

    if (overlap && (event.kind === 'A' || event.kind === 'rest')) {
      wx.showToast({ title: `与${overlap.title}时间重叠`, icon: 'none', duration: 2500 })
    }

    this.setData({
      'form.title': '',
      'form.fixed': false,
      preview: ''
    })

    if (event.kind === 'C') {
      this.askGap(event)
      return
    }

    getApp().globalData.timelineDate = event.date
    wx.switchTab({ url: '/pages/timeline/timeline' })
  },

  askGap(event) {
    const store = getStore()
    const active = store.getGap()
    wx.showModal({
      title: '短时事件已保存',
      content: active && active.status === 'doing' ? '当前有一段填缝进行中。要先结束它，再开始这一段吗？' : '现在就开始填缝吗？',
      confirmText: '现在开始',
      cancelText: '稍后',
      success: (res) => {
        if (!res.confirm) {
          getApp().globalData.timelineDate = event.date
          wx.switchTab({ url: '/pages/timeline/timeline' })
          return
        }
        if (active && active.status === 'doing' && active.eventId !== event.id) {
          store.update(active.eventId, { gapStatus: 'archived' })
          store.clearGap()
        }
        wx.navigateTo({ url: `/pages/gap/gap?id=${event.id}` })
      }
    })
  }
})

function labelOf(kind) {
  if (kind === 'A') return '定时'
  if (kind === 'C') return '短时'
  if (kind === 'rest') return '休息'
  return '择时'
}
