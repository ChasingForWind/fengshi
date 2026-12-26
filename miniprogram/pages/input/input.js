const { createEvent } = require('../../services/eventModel')
const { validateEvent, findOverlap } = require('../../services/eventRules')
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
    form: {
      title: '',
      kind: 'A',
      startAt: '09:00',
      endAt: '10:00',
      ddl: '',
      sessionMin: '60',
      durationMin: '8',
      fixed: false
    }
  },

  onShow() {
    const date = this.data.date || todayStr()
    this.setData({
      date,
      dateLabel: formatDateLabel(date),
      'form.ddl': this.data.form.ddl || date
    })
  },

  onTitle(e) {
    this.setData({ 'form.title': e.detail.value })
  },

  onKind(e) {
    this.setData({ 'form.kind': e.currentTarget.dataset.kind })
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
      'form.fixed': false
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
