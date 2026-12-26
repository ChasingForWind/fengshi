const { groupTimeline, kindLabel } = require('../../services/eventRules')
const { todayStr, addDays, formatDateLabel, weekdayLabel } = require('../../utils/time')

function getStore() {
  return getApp().globalData.store
}

function decorate(event) {
  return {
    ...event,
    label: kindLabel(event),
    tone: event.fixed ? 'occupy' : event.kind === 'B' && event.placed ? 'A' : event.kind,
    meta: metaText(event)
  }
}

function metaText(event) {
  if (event.kind === 'B' && !event.placed) {
    return `${event.sessionMin || 0} 分钟 · ${event.ddl || '无期限'} 截止`
  }
  if (event.kind === 'C') {
    return `${event.durationMin || 0} 分钟 · ${event.gapStatus === 'archived' ? '已结束' : '可填缝'}`
  }
  return `${event.startAt}–${event.endAt} · ${event.durationMin || 0} 分钟`
}

Page({
  data: {
    date: '',
    dateLabel: '',
    days: [],
    axis: [],
    pending: [],
    shorts: [],
    empty: true,
    canSuggest: false
  },

  onShow() {
    const app = getApp()
    const date = app.globalData.timelineDate || this.data.date || todayStr()
    app.globalData.timelineDate = ''
    this.setDate(date)
    app.syncGapBadge()
  },

  onPullDownRefresh() {
    this.refresh()
    wx.stopPullDownRefresh()
  },

  setDate(date) {
    this.setData({ date })
    this.refresh()
  },

  refresh() {
    const date = this.data.date || todayStr()
    const grouped = groupTimeline(getStore().list(), date)
    const days = []
    for (let i = -3; i <= 3; i += 1) {
      const value = addDays(date, i)
      days.push({
        value,
        day: value.slice(8),
        week: weekdayLabel(value),
        on: value === date,
        today: value === todayStr()
      })
    }
    const pendingOpen = grouped.pending.filter((event) => event.suggestIgnoredOn !== date)
    this.setData({
      date,
      dateLabel: formatDateLabel(date),
      days,
      axis: grouped.axis.map(decorate),
      pending: grouped.pending.map(decorate),
      shorts: grouped.shorts.map(decorate),
      empty: !grouped.axis.length && !grouped.pending.length && !grouped.shorts.length,
      canSuggest: pendingOpen.length > 0
    })
  },

  onPickDay(e) {
    this.setDate(e.currentTarget.dataset.date)
  },

  onToggle(e) {
    const id = e.currentTarget.dataset.id
    getStore().toggleDone(id)
    this.refresh()
  },

  onDelete(e) {
    const id = e.currentTarget.dataset.id
    wx.showModal({
      title: '删除事件',
      content: '确定删除这条事件？',
      success: (res) => {
        if (!res.confirm) return
        const gap = getStore().getGap()
        if (gap && gap.eventId === id) {
          getStore().clearGap()
          getApp().syncGapBadge()
        }
        getStore().remove(id)
        this.refresh()
      }
    })
  },

  onStartGap(e) {
    const id = e.currentTarget.dataset.id
    const store = getStore()
    const active = store.getGap()
    if (active && active.status === 'doing' && active.eventId !== id) {
      wx.showModal({
        title: '填缝进行中',
        content: '当前有一段填缝进行中，是否结束后再开始新的？',
        success: (res) => {
          if (!res.confirm) return
          store.update(active.eventId, { gapStatus: 'archived' })
          store.clearGap()
          wx.navigateTo({ url: `/pages/gap/gap?id=${id}` })
        }
      })
      return
    }
    wx.navigateTo({ url: `/pages/gap/gap?id=${id}` })
  },

  onSuggest() {
    if (!this.data.canSuggest) return
    wx.navigateTo({ url: `/pages/suggest/suggest?date=${this.data.date}` })
  }
})
