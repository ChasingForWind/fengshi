const { applyPackToTasks, reorderByIds, removeAndRepack } = require('./schedule')

const KEY = 'fengshi_tasks_v0'

function createTaskStore(storage) {
  function read() {
    const raw = storage.getItem(KEY)
    return Array.isArray(raw) ? raw : []
  }

  function write(tasks) {
    storage.setItem(KEY, tasks)
    return tasks
  }

  return {
    list() {
      return read()
    },
    add(task) {
      const tasks = read()
      tasks.push(task)
      return write(tasks)
    },
    update(id, patch) {
      const tasks = read().map((t) => (t.id === id ? { ...t, ...patch } : t))
      return write(tasks)
    },
    remove(id) {
      return write(removeAndRepack(read(), id))
    },
    replaceAll(tasks) {
      return write(tasks)
    },
    ensureDefaultSchedule() {
      const tasks = read()
      if (!tasks.length) return tasks
      const need = tasks.some((t) => !t.scheduled || !t.startAt)
      if (!need) return tasks
      return write(applyPackToTasks(tasks))
    },
    reorder(orderedIds) {
      return write(reorderByIds(read(), orderedIds))
    },
    applyAiSlots(slots) {
      const byId = {}
      ;(slots || []).forEach((s) => {
        byId[s.id] = s
      })
      const tasks = read().map((t) => {
        if (!byId[t.id]) return t
        return {
          ...t,
          startAt: byId[t.id].startAt,
          endAt: byId[t.id].endAt,
          scheduled: true
        }
      })
      return write(tasks)
    },
    startTask(id) {
      const tasks = read()
      const target = tasks.find((t) => t.id === id)
      if (!target) return tasks
      const remainingSec =
        target.remainingSec != null ? target.remainingSec : target.durationMin * 60
      return write(
        tasks.map((t) =>
          t.id === id ? { ...t, status: 'doing', remainingSec } : t
        )
      )
    },
    pauseTask(id) {
      const tasks = read()
      return write(
        tasks.map((t) =>
          t.id === id && t.status === 'doing' ? { ...t, status: 'todo' } : t
        )
      )
    },
    tickTask(id, remainingSec) {
      return write(
        read().map((t) =>
          t.id === id ? { ...t, remainingSec: Math.max(0, remainingSec) } : t
        )
      )
    },
    completeTask(id) {
      return write(
        read().map((t) =>
          t.id === id
            ? { ...t, status: 'done', remainingSec: 0 }
            : t
        )
      )
    }
  }
}

module.exports = { createTaskStore }
