function getStore() {
  return getApp().globalData.store
}

Page({
  data: {
    tasks: []
  },

  onShow() {
    const store = getStore()
    store.ensureDefaultSchedule()
    this.refresh()
  },

  refresh() {
    this.setData({ tasks: getStore().list() })
  },

  onDelete(e) {
    const id = e.currentTarget.dataset.id
    wx.showModal({
      title: '删除任务',
      content: '确定删除并重排后续时段？',
      success: (res) => {
        if (res.confirm) {
          getStore().remove(id)
          this.refresh()
        }
      }
    })
  },

  onMove(e) {
    const { id, dir } = e.currentTarget.dataset
    const tasks = getStore().list()
    const idx = tasks.findIndex((t) => t.id === id)
    if (idx < 0) return
    const swap = dir === 'up' ? idx - 1 : idx + 1
    if (swap < 0 || swap >= tasks.length) return
    const ids = tasks.map((t) => t.id)
    const tmp = ids[idx]
    ids[idx] = ids[swap]
    ids[swap] = tmp
    getStore().reorder(ids)
    this.refresh()
  },

  onStart(e) {
    const id = e.currentTarget.dataset.id
    wx.navigateTo({ url: `/pages/focus/focus?id=${id}` })
  }
})
