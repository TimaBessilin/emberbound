import { appearance } from '../../ui/armory.js'
import { BALANCE } from '../../core/balance.js'

// Milliseconds per drawing. The anvil, fire and clang share one contact frame.
export const cadence = {
  idle: [155, 145, 170, 160, 155, 110, 140, 165],
  work: [85, 85, 100, 75, 45, 65, 60, 75, 80, 90, 100, 90],
  heavy: [95, 85, 100, 110, 100, 125, 75, 45, 85, 65, 70, 85, 90, 100, 105, 100],
  finish: [95, 100, 120, 165, 200, 135, 120, 100, 85, 95],
}
export const impacts = { work: 5, heavy: 8 }
export const rolls = {}
let offset = 0
for (const [clip, times] of Object.entries(cadence)) {
  const at = offset
  rolls[clip] = times.map((duration, i) => {
    const time = offset
    offset += duration
    return { clip, i, key: clip + '/' + i, duration, time, local: time - at }
  })
}
rolls.reel = Object.values(rolls).flat()
export const period = offset
export function atTime(ms) {
  const t = ((ms % period) + period) % period
  const frame = rolls.reel.findLast((f) => f.time <= t)
  return poseAt(frame, t - frame.time)
}
export function poseAt(frame, elapsed = 0) {
  const { clip, i, local, time } = frame
  const phase = local + elapsed
  const contact = clip in impacts ? phase - rolls[clip][impacts[clip]].local : Infinity
  const age = time + elapsed
  const heat = 0.5 - 0.5 * Math.cos((2 * Math.PI * age) / period)
  return { clip, i, time: age, phase, contact: contact < 0 ? Infinity : contact, heat }
}

// Keep the studio's full windup, follow-through and inspection. Automated
// orders have one measured strike, leaving the second half for the reveal.
const begin = rolls.work[0].time
const finish = rolls.finish[0].time
const workTime = rolls.heavy[0].time - begin
export const orderTime = period - begin
export const autoTime = 2000
export const appraisal = finish - begin + 440
export const strikeTimes = Object.entries(impacts).map(([clip, i]) => rolls[clip][i].time - begin)
const ranks = BALANCE.FORGE_TIER_WEIGHTS
export const workshopTier = (level) => (level >= ranks.A.min ? 3 : level >= ranks.B.min ? 2 : 1)

export const pattern = appearance

export function smithPose(now, age = Infinity, reduced = false, auto = false) {
  if (reduced) return age < 950 ? poseAt(rolls.finish[4]) : poseAt(rolls.idle[0])
  const duration = auto ? autoTime : orderTime
  if (age < duration) {
    if (auto && age >= workTime) {
      return atTime(finish + ((age - workTime) * (period - finish)) / (autoTime - workTime))
    }
    return atTime(begin + Math.max(0, age))
  }
  // Practice strokes don't make items. Leave two full breaths between pairs.
  const t = Number.isFinite(age) ? age - duration : now
  const beat = t % (finish + begin)
  return atTime(beat < finish ? beat : beat - finish)
}
