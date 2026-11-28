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
      const tip = tasks.length
        ? '没有新增任务：进过浏览页会默认排期。请再录一条新任务，或清空后重试'
        : '请先录入任务'
      wx.showToast({ title: tip, icon: 'none', duration: 3500 })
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
      const msg =
        (e && (e.message || e.errMsg)) ||
        (typeof e === 'string' ? e : '') ||
        '规划失败，请重试'
      console.error('[AI计划失败]', e)
      wx.showToast({ title: String(msg).slice(0, 40), icon: 'none', duration: 3500 })
    }
  },

  onBrowse() {
    wx.navigateTo({ url: '/pages/browse/browse' })
  }
})
