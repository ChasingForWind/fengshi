function getManager() {
  try {
    const plugin = requirePlugin('WechatSI')
    return plugin.getRecordRecognitionManager()
  } catch (e) {
    return null
  }
}

function ensureRecordAuth() {
  return new Promise((resolve) => {
    const ask = () => {
      wx.getSetting({
        success(res) {
          if (res.authSetting['scope.record']) {
            resolve({ ok: true })
            return
          }
          wx.authorize({
            scope: 'scope.record',
            success: () => resolve({ ok: true }),
            fail: () => resolve({ ok: false, reason: 'denied' })
          })
        },
        fail: () => resolve({ ok: false, reason: 'denied' })
      })
    }

    if (typeof wx.requirePrivacyAuthorize === 'function') {
      wx.requirePrivacyAuthorize({
        success: ask,
        fail: () => resolve({ ok: false, reason: 'denied' })
      })
      return
    }
    ask()
  })
}

module.exports = { getManager, ensureRecordAuth }
