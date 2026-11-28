const { AI_BASE_URL } = require('../config')

/**
 * 调用自有 Java 规划服务（DeepSeek + 规则兜底）。
 * @returns {Promise<Array<{id,startAt,endAt}>>}
 */
function planNewTasks({ tasks }) {
  const base = (AI_BASE_URL || '').replace(/\/$/, '')
  if (!base) {
    return Promise.reject(new Error('AI_BASE_URL 未配置'))
  }

  const news = (tasks || []).filter((t) => !t.scheduled)
  if (!news.length) {
    return Promise.reject(new Error('没有新增任务'))
  }

  return new Promise((resolve, reject) => {
    wx.request({
      url: base + '/api/v1/plan',
      method: 'POST',
      timeout: 60000,
      header: { 'content-type': 'application/json' },
      data: { tasks },
      success(res) {
        if (res.statusCode === 400) {
          reject(new Error((res.data && res.data.message) || '没有新增任务'))
          return
        }
        if (res.statusCode < 200 || res.statusCode >= 300) {
          reject(new Error((res.data && res.data.message) || '规划失败'))
          return
        }
        const slots = res.data && res.data.slots
        if (!Array.isArray(slots) || !slots.length) {
          reject(new Error('规划结果为空'))
          return
        }
        resolve(slots)
      },
      fail(err) {
        reject(err || new Error('网络错误'))
      }
    })
  })
}

module.exports = { planNewTasks }
