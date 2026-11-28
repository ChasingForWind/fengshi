function getStore() {
  return getApp().globalData.store
}

function formatSec(sec) {
  const s = Math.max(0, Math.floor(sec || 0))
  const m = Math.floor(s / 60)
  const r = s % 60
  const pad = (n) => (n < 10 ? '0' + n : String(n))
  return pad(m) + ':' + pad(r)
}

Page({
  data: {
    mode: 'block',
    block: null,
    micro: null,
    overlayMicro: null,
    microTodos: [],
    blockDisplay: '00:00',
    microDisplay: '00:00'
  },

  timer: null,
  blockRemain: 0,
  microRemain: 0,

  onLoad(query) {
    const id = query.id
    const store = getStore()
    const task = store.list().find((t) => t.id === id)
    if (!task) {
      wx.showToast({ title: '任务不存在', icon: 'none' })
      setTimeout(() => wx.navigateBack(), 500)
      return
    }
    store.startTask(id)
    if (task.type === 'block') {
      this.blockRemain = task.remainingSec != null ? task.remainingSec : task.durationMin * 60
      this.setData({
        mode: 'block',
        block: Object.assign({}, task, { remainingSec: this.blockRemain }),
        blockDisplay: formatSec(this.blockRemain),
        microTodos: this.listMicroTodos(id)
      })
    } else {
      this.microRemain = task.remainingSec != null ? task.remainingSec : task.durationMin * 60
      this.setData({
        mode: 'micro',
        micro: Object.assign({}, task, { remainingSec: this.microRemain }),
        microDisplay: formatSec(this.microRemain),
        block: null,
        overlayMicro: null
      })
    }
    this.startTick()
  },

  listMicroTodos(excludeId) {
    return getStore()
      .list()
      .filter((t) => t.type === 'micro' && t.status !== 'done' && t.id !== excludeId)
  },

  startTick() {
    this.clearTick()
    this.timer = setInterval(() => {
      if (this.data.block && this.data.block.status !== 'done') {
        this.blockRemain = Math.max(0, this.blockRemain - 1)
        getStore().tickTask(this.data.block.id, this.blockRemain)
        this.setData({ blockDisplay: formatSec(this.blockRemain) })
      }
      const micro = this.data.overlayMicro || (this.data.mode === 'micro' ? this.data.micro : null)
      if (micro && micro.status !== 'done') {
        this.microRemain = Math.max(0, this.microRemain - 1)
        getStore().tickTask(micro.id, this.microRemain)
        this.setData({ microDisplay: formatSec(this.microRemain) })
      }
    }, 1000)
  },

  clearTick() {
    if (this.timer) {
      clearInterval(this.timer)
      this.timer = null
    }
  },

  onStartMicro(e) {
    const id = e.currentTarget.dataset.id
    const store = getStore()
    store.startTask(id)
    const task = store.list().find((t) => t.id === id)
    if (!task) return
    this.microRemain = task.remainingSec != null ? task.remainingSec : task.durationMin * 60
    this.setData({
      overlayMicro: Object.assign({}, task, { remainingSec: this.microRemain }),
      microDisplay: formatSec(this.microRemain),
      microTodos: this.listMicroTodos(this.data.block && this.data.block.id)
    })
  },

  onCompleteMicro() {
    const micro = this.data.overlayMicro || this.data.micro
    if (!micro) return
    getStore().completeTask(micro.id)
    if (this.data.overlayMicro) {
      this.setData({
        overlayMicro: null,
        microTodos: this.listMicroTodos(this.data.block && this.data.block.id)
      })
      return
    }
    this.clearTick()
    wx.navigateBack()
  },

  onCompleteBlock() {
    if (!this.data.block) return
    getStore().completeTask(this.data.block.id)
    this.clearTick()
    wx.navigateBack()
  },

  onUnload() {
    // 离开则暂停：冻结 remaining
    const store = getStore()
    if (this.data.block && this.data.block.status !== 'done') {
      store.tickTask(this.data.block.id, this.blockRemain)
      store.pauseTask(this.data.block.id)
    }
    const micro = this.data.overlayMicro || this.data.micro
    if (micro && micro.status !== 'done') {
      store.tickTask(micro.id, this.microRemain)
      store.pauseTask(micro.id)
    }
    this.clearTick()
  }
})
