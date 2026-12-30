// Use one virtual timeline for timeouts, cooldowns and animation deadlines.
// No player data, browser state or system clock is accessed.
export function installClock() {
  let now = 0
  let serial = 0
  const timers = new Map()
  function add(fn, ms, repeat) {
    const step = Math.max(1, ms || 0)
    timers.set(++serial, { fn, step, at: now + step, repeat })
    return serial
  }
  globalThis.setTimeout = (fn, ms) => add(fn, ms, false)
  globalThis.setInterval = (fn, ms) => add(fn, ms, true)
  globalThis.clearInterval = globalThis.clearTimeout = (key) => timers.delete(key)
  Date.now = () => 1800000000000 + now
  globalThis.performance = { now: () => now }
  return (end, done = () => false) => {
    while (!done()) {
      let id, next
      for (const [key, timer] of timers) {
        if (!next || timer.at < next.at) {
          id = key
          next = timer
        }
      }
      if (!next || next.at > end) {
        now = end
        return
      }
      now = next.at
      if (next.repeat) next.at += next.step
      else timers.delete(id)
      next.fn()
    }
  }
}
