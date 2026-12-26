const { buildMicroTasks, remainingSec, formatClock } = require('../../services/gapPlan')

function getStore() {
  return getApp().globalData.store
}

Page({
  data: {
    event: null,
    tasks: [],
    clock: '00:00',
    ended: false,
    doneCount: 0
  },

  timer: null,

  onLoad(query) {
    this.eventId = query.id
    this.startOrResume()
  },

  onShow() {
    if (this.eventId) this.startOrResume()
  },

  onUnload() {
    this.clearTick()
  },

  startOrResume() {
    const store = getStore()
    const event = store.get(this.eventId)
    if (!event || event.kind !== 'C') {
      wx.showToast({ title: '短时事件不存在', icon: 'none' })
      setTimeout(() => wx.navigateBack(), 400)
      return
    }

    let gap = store.getGap()
    if (gap && gap.status === 'doing' && gap.eventId !== event.id) {
      wx.showToast({ title: '已有一段填缝进行中', icon: 'none' })
      setTimeout(() => wx.navigateBack(), 400)
      return
    }

    if (!gap || gap.eventId !== event.id || gap.status !== 'doing') {
      gap = {
        eventId: event.id,
        startedAt: Date.now(),
        durationMin: event.durationMin,
        tasks: buildMicroTasks(event.durationMin),
        status: 'doing'
      }
      store.saveGap(gap)
      store.update(event.id, { gapStatus: 'doing' })
      getApp().syncGapBadge()
    }

    this.gap = gap
    this.setData({
      event,
      tasks: gap.tasks,
      ended: false,
      doneCount: gap.tasks.filter((task) => task.done).length
    })
    this.tick()
    this.startTick()
  },

  startTick() {
    this.clearTick()
    this.timer = setInterval(() => this.tick(), 1000)
  },

  clearTick() {
    if (this.timer) {
      clearInterval(this.timer)
      this.timer = null
    }
  },

  tick() {
    const left = remainingSec(this.gap)
    this.setData({ clock: formatClock(left) })
    if (left <= 0) this.finish(false)
  },

  onToggle(e) {
    if (this.data.ended) return
    const id = e.currentTarget.dataset.id
    const tasks = this.gap.tasks.map((task) => (task.id === id ? { ...task, done: !task.done } : task))
    this.gap = { ...this.gap, tasks }
    getStore().saveGap(this.gap)
    this.setData({
      tasks,
      doneCount: tasks.filter((task) => task.done).length
    })
  },

  onEarlyEnd() {
    wx.showModal({
      title: '提前结束',
      content: '确定结束这一段填缝？',
      success: (res) => {
        if (res.confirm) this.finish(true)
      }
    })
  },

  finish(early) {
    if (this.data.ended) return
    this.clearTick()
    const store = getStore()
    const doneCount = (this.gap.tasks || []).filter((task) => task.done).length
    store.update(this.eventId, { gapStatus: 'archived' })
    store.clearGap()
    getApp().syncGapBadge()
    this.setData({
      ended: true,
      doneCount,
      clock: early ? this.data.clock : '00:00'
    })
  },

  onBack() {
    const event = getStore().get(this.eventId)
    getApp().globalData.timelineDate = event ? event.date : ''
    wx.switchTab({ url: '/pages/timeline/timeline' })
  }
})
