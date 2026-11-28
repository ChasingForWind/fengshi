function createMemoryStorage(seed = {}) {
  const data = { ...seed }
  return {
    getItem(key) {
      return data[key] == null ? null : data[key]
    },
    setItem(key, value) {
      data[key] = value
    }
  }
}

function createWxStorage() {
  return {
    getItem(key) {
      try {
        const v = wx.getStorageSync(key)
        return v === '' ? null : v
      } catch (e) {
        return null
      }
    },
    setItem(key, value) {
      wx.setStorageSync(key, value)
    }
  }
}

module.exports = { createMemoryStorage, createWxStorage }
