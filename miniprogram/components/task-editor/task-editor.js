Component({
  properties: {
    show: {
      type: Boolean,
      value: false
    }
  },

  data: {
    type: 'block',
    title: '',
    durationMin: '60'
  },

  observers: {
    show(v) {
      if (v) {
        this.setData({
          type: 'block',
          title: '',
          durationMin: '60'
        })
      }
    }
  },

  methods: {
    noop() {},

    onType(e) {
      const type = e.currentTarget.dataset.type
      const patch = { type }
      if (type === 'micro' && (!this.data.durationMin || this.data.type === 'block')) {
        patch.durationMin = '8'
      }
      if (type === 'block' && this.data.type === 'micro') {
        patch.durationMin = '60'
      }
      this.setData(patch)
    },

    onTitle(e) {
      this.setData({ title: e.detail.value })
    },

    onDuration(e) {
      this.setData({ durationMin: e.detail.value })
    },

    onClose() {
      this.triggerEvent('close')
    },

    onSave() {
      const title = (this.data.title || '').trim()
      const durationMin = Number(this.data.durationMin)
      if (!title) {
        wx.showToast({ title: '请填写任务名称', icon: 'none' })
        return
      }
      if (!durationMin || durationMin <= 0) {
        wx.showToast({ title: '请填写有效时长', icon: 'none' })
        return
      }
      this.triggerEvent('save', {
        title,
        type: this.data.type,
        durationMin
      })
    }
  }
})
