const { createTaskStore } = require('./services/taskStore')
const { createWxStorage } = require('./services/storage')

App({
  onLaunch() {
    this.globalData.store = createTaskStore(createWxStorage())
  },
  globalData: {
    store: null
  }
})
