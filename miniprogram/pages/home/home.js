const { createTask } = require('../../services/taskModel')
const { planNewTasks } = require('../../services/aiPlanner')

function getStore() {
  return getApp().globalData.store
}

Page({
  data: {
    count: 0,
    unscheduled: 0,
    showEditor: false,
    form: {
      type: 'block',
      title: '',
      durationMin: 60
    }
  },

  onShow() {
    this.refresh()
  },

  refresh() {
    const list = getStore().list()
    this.setData({
      count: list.length,
      unscheduled: list.filter((t) => !t.scheduled).length
    })
  },

  onOpenEditor() {
    this.setData({
      showEditor: true,
      form: { type: 'block', title: '', durationMin: 60 }
    })
  },

  onCloseEditor() {
    this.setData({ showEditor: false })
  },

  onType(e) {
    const type = e.currentTarget.dataset.type
    this.setData({
      'form.type': type,
      'form.durationMin': type === 'micro' ? 8 : 60
    })
  },

  onTitle(e) {
    this.setData({ 'form.title': e.detail.value })
  },

  onDuration(e) {
    this.setData({ 'form.durationMin': e.detail.value })
  },

  onSave() {
    const { title, type, durationMin } = this.data.form
    if (!String(title).trim()) {
      wx.showToast({ title: '请填写任务名称', icon: 'none' })
      return
    }
    const dur = Number(durationMin)
    if (!Number.isFinite(dur) || dur <= 0) {
      wx.showToast({ title: '时长需大于 0', icon: 'none' })
      return
    }
    getStore().add(createTask({ title, type, durationMin: dur }))
    this.setData({ showEditor: false })
    this.refresh()
    wx.showToast({ title: '已保存', icon: 'success' })
  },

  async onAiPlan() {
    const store = getStore()
    const tasks = store.list()
    const news = tasks.filter((t) => !t.scheduled)
    if (!news.length) {
      wx.showToast({ title: '没有新增任务可排', icon: 'none' })
      return
    }
    wx.showLoading({ title: 'AI 规划中' })
    try {
      const slots = await planNewTasks({ tasks })
      store.applyAiSlots(slots)
      wx.hideLoading()
      wx.showToast({ title: '已为新增任务更新时段', icon: 'none' })
      this.refresh()
    } catch (e) {
      wx.hideLoading()
      wx.showToast({ title: '规划失败，请重试', icon: 'none' })
    }
  },

  onBrowse() {
    wx.navigateTo({ url: '/pages/browse/browse' })
  }
})
