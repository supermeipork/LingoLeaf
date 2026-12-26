import { defaults, type Settings } from './core.ts'

const week = 7 * 24 * 60 * 60 * 1000

export function effectiveDensity(density: number, weeklyStart: number, now = Date.now()) {
  const weeks = weeklyStart ? Math.floor(Math.max(0, now - weeklyStart) / week) : 0
  return Math.min(100, density + weeks * 5)
}

export class Library {
  prefs = { ...defaults }
  excluded = false
  weeklyStart = 0
  private siteKey: string
  private listeners = new Set<() => void>()
  private timer?: number

  constructor(host = '') {
    this.siteKey = 'pause/' + host
  }

  get density() {
    return effectiveDensity(this.prefs.density, this.weeklyStart)
  }

  private accept(key: string, value: unknown) {
    if (key === this.siteKey) this.excluded = value === true
    else if (key === 'weeklyStart') this.weeklyStart = Number(value) || 0
    else if (Object.hasOwn(defaults, key)) {
      Object.assign(this.prefs, { [key]: value ?? defaults[key as keyof Settings] })
    } else return false
    return true
  }

  private notify = () => {
    window.clearTimeout(this.timer)
    if (this.weeklyStart && this.density < 100) {
      const elapsed = Math.max(0, Date.now() - this.weeklyStart)
      this.timer = window.setTimeout(this.notify, week - (elapsed % week))
    }
    this.listeners.forEach(fn => fn())
  }

  async init() {
    const pending = new Set<string>()
    let loading = true
    chrome.storage.local.onChanged.addListener(changes => {
      let changed = false
      for (const [key, change] of Object.entries(changes)) {
        if (!this.accept(key, change.newValue)) continue
        if (loading) pending.add(key)
        changed = true
      }
      if (changed && !loading) this.notify()
    })
    const keys = [...Object.keys(defaults), 'weeklyStart', this.siteKey]
    const data = await chrome.storage.local.get(keys)
    for (const [key, value] of Object.entries(data)) {
      if (!pending.has(key)) this.accept(key, value)
    }
    loading = false
    pending.clear()
    this.notify()
    window.addEventListener('pageshow', event => {
      if (event.persisted) this.notify()
    })
    return this
  }

  subscribe(fn: () => void) {
    this.listeners.add(fn)
    fn()
  }

  configure(change: Partial<Settings>) {
    const restart = change.density !== undefined && !!this.weeklyStart
    const updates = { ...change, ...(restart ? { weeklyStart: Date.now() } : {}) }
    return chrome.storage.local.set(updates)
  }

  setWeekly(value: boolean) {
    return chrome.storage.local.set({ weeklyStart: value ? Date.now() : 0, density: this.density })
  }

  setSite(enabled: boolean) {
    return enabled ? chrome.storage.local.remove(this.siteKey) : chrome.storage.local.set({ [this.siteKey]: true })
  }
}
