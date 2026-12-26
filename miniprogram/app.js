const { createEventStore } = require('./services/eventStore')
const { createWxStorage } = require('./services/storage')

App({
  onLaunch() {
    this.globalData.store = createEventStore(createWxStorage())
    this.syncGapBadge()
  },
  onShow() {
    this.syncGapBadge()
  },
  syncGapBadge() {
    const store = this.globalData.store
    if (!store) return
    const gap = store.getGap()
    if (gap && gap.status === 'doing') {
      wx.setTabBarBadge({ index: 1, text: '·' })
    } else {
      wx.removeTabBarBadge({ index: 1 })
    }
  },
  globalData: {
    store: null,
    timelineDate: ''
  }
})
