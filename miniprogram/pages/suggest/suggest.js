const { suggestSlots } = require('../../services/suggestSlots')
const { todayStr, formatDateLabel, durationBetween } = require('../../utils/time')

function getStore() {
  return getApp().globalData.store
}

Page({
  data: {
    date: '',
    dateLabel: '',
    suggestions: [],
    failed: []
  },

  onLoad(query) {
    const date = query.date || todayStr()
    this.setData({
      date,
      dateLabel: formatDateLabel(date)
    })
    this.refresh()
  },

  refresh() {
    const result = suggestSlots(getStore().list(), this.data.date)
    this.setData({
      suggestions: result.suggestions,
      failed: result.failed
    })
  },

  onAdopt(e) {
    const id = e.currentTarget.dataset.id
    const slot = this.data.suggestions.find((item) => item.id === id)
    if (!slot) return
    getStore().update(id, {
      startAt: slot.startAt,
      endAt: slot.endAt,
      placed: true,
      durationMin: durationBetween(slot.startAt, slot.endAt)
    })
    this.refresh()
  },

  onIgnore(e) {
    const id = e.currentTarget.dataset.id
    getStore().update(id, { suggestIgnoredOn: this.data.date })
    this.refresh()
  },

  onBack() {
    getApp().globalData.timelineDate = this.data.date
    wx.navigateBack()
  }
})
