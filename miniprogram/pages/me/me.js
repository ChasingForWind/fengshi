const { dayStats } = require('../../services/eventRules')
const { todayStr } = require('../../utils/time')

function getStore() {
  return getApp().globalData.store
}

Page({
  data: {
    doneCount: 0,
    focusHours: 0,
    rate: 0,
    remindOn: true,
    preferVoice: true
  },

  onShow() {
    const store = getStore()
    const stats = dayStats(store.list(), todayStr())
    const settings = store.getSettings()
    this.setData({
      doneCount: stats.doneCount,
      focusHours: stats.focusHours,
      rate: stats.rate,
      remindOn: settings.remindOn,
      preferVoice: settings.preferVoice
    })
  },

  onRemind(e) {
    const remindOn = !!e.detail.value
    getStore().saveSettings({ remindOn })
    this.setData({ remindOn })
    wx.showToast({ title: remindOn ? '提醒已开启' : '提醒已关闭', icon: 'none' })
  },

  onPrefer(e) {
    const preferVoice = e.currentTarget.dataset.voice === '1'
    getStore().saveSettings({ preferVoice })
    this.setData({ preferVoice })
  }
})
