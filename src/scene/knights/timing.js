import { durations } from './pixels.js'

const contact = { slash: 4, heavy: 6 }
const travel = {
  slash: [0, -5, 5, 62, 121, 119, 93, 53, 20, 0],
  heavy: [0, -4, -8, -12, 6, 72, 125, 122, 90, 54, 17, 0],
}
const length = (clip, start = 0, end) => durations[clip].slice(start, end).reduce((a, b) => a + b, 0)
const cycle = length('idle')
function sample(clip, ms, start = 0, end = durations[clip].length) {
  let frame = start
  while (frame < end - 1 && ms >= durations[clip][frame]) ms -= durations[clip][frame++]
  return { clip, frame, advance: travel[clip]?.[frame] || 0 }
}
export function rest(ms = 0) {
  return sample('idle', ms % cycle)
}

export function swing(weapon, number, combo) {
  const strong =
    weapon === 'maul' || weapon === 'daggers'
      ? combo
      : number % (['hammer', 'bloodaxe'].includes(weapon) ? 2 : 3) === 0
  return strong ? 'heavy' : 'slash'
}

// The combat clock owns the contact frame. Windup can shorten at high speed,
// but cannot reach impact until the attacker emits its actual strike.
export function combatPose({ now, until = Infinity, interval = 1000, next = 'slash', last, hurt, reduced }) {
  if (reduced) return rest()
  const pain = hurt ? now - hurt.start : Infinity
  const age = last ? Math.max(0, now - last.start) : Infinity
  if (last) {
    const { clip } = last,
      at = contact[clip]
    const tail = length(clip, at)
    // Reserve the next windup even if an equipment swap speeds up the clock.
    const cadence = Number.isFinite(until) ? Math.min(interval, last.interval) : last.interval
    const recover = Math.min(tail, Math.max(50, cadence * 0.47))
    if (age < recover && (age < Math.min(70, recover * 0.23) || pain > age)) {
      return sample(clip, (age * tail) / recover, at)
    }
  }
  const end = contact[next]
  const lead = length(next, 0, end)
  const windup = Math.min(lead, interval * 0.49)
  if (until >= 0 && until < windup) return sample(next, lead * (1 - until / windup), 0, end)
  if (pain < age && pain < length('hurt')) return sample('hurt', Math.max(0, pain))
  return rest(now)
}
