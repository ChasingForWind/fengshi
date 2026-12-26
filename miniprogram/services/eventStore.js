const EVENTS_KEY = 'fengshi_events_v25'
const SETTINGS_KEY = 'fengshi_settings_v25'
const GAP_KEY = 'fengshi_gap_v25'

const DEFAULT_SETTINGS = {
  remindOn: true,
  preferVoice: true
}

function createEventStore(storage) {
  function readEvents() {
    const raw = storage.getItem(EVENTS_KEY)
    return Array.isArray(raw) ? raw : []
  }

  function writeEvents(events) {
    storage.setItem(EVENTS_KEY, events)
    return events
  }

  return {
    list() {
      return readEvents()
    },
    listByDate(date) {
      return readEvents().filter((event) => event.date === date)
    },
    get(id) {
      return readEvents().find((event) => event.id === id) || null
    },
    add(event) {
      const events = readEvents()
      events.push(event)
      writeEvents(events)
      return event
    },
    update(id, patch) {
      const events = readEvents().map((event) => (event.id === id ? { ...event, ...patch } : event))
      writeEvents(events)
      return events.find((event) => event.id === id) || null
    },
    remove(id) {
      return writeEvents(readEvents().filter((event) => event.id !== id))
    },
    toggleDone(id) {
      const events = readEvents()
      const target = events.find((event) => event.id === id)
      if (!target || target.fixed) return events
      return writeEvents(events.map((event) => (event.id === id ? { ...event, done: !event.done } : event)))
    },
    getSettings() {
      const raw = storage.getItem(SETTINGS_KEY)
      return { ...DEFAULT_SETTINGS, ...(raw && typeof raw === 'object' ? raw : {}) }
    },
    saveSettings(patch) {
      const next = { ...this.getSettings(), ...patch }
      storage.setItem(SETTINGS_KEY, next)
      return next
    },
    getGap() {
      const raw = storage.getItem(GAP_KEY)
      return raw && typeof raw === 'object' ? raw : null
    },
    saveGap(session) {
      storage.setItem(GAP_KEY, session)
      return session
    },
    clearGap() {
      storage.setItem(GAP_KEY, null)
    }
  }
}

module.exports = {
  EVENTS_KEY,
  SETTINGS_KEY,
  GAP_KEY,
  DEFAULT_SETTINGS,
  createEventStore
}
