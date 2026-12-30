import { drawSmith } from './smith.js'
import { drawCaravan, drawRigging } from './caravan.js'
import { drawHearth, drawSparks } from './hearth.js'
import { drawAnvil, drawBillet } from './anvil.js'
import { smithPose, pattern, workshopTier, strikeTimes, orderTime, autoTime, appraisal } from './forging.js'
import { bench } from '../workshop.js'

const unit = 4.75,
  left = 22,
  top = 30
// Move the whole striking surface (including sparks) clear of the beard.
const offset = 10
// Follow the roof seam above the swinging lantern, even at rest.
const stitches = [
  [16, 45],
  [18, 41],
  [21, 37],
  [25, 34],
  [29, 32],
  [33, 30],
  [37, 28],
  [41, 27],
  [45, 26],
  [49, 25],
]
export const anvilPoint = [left + (124 + offset) * unit, top + 79 * unit]
function tile(w, h, draw) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const c = canvas.getContext('2d')
  c.imageSmoothingEnabled = false
  draw?.(c)
  return canvas
}

// Copper around the hub, a rail of warm bulbs, and finally gold stitches.
// The canopy stays free for the actual boss standards.
function trim(c, level, journeys) {
  const { b, line, plate, oval } = bench(c, 1)
  if (level >= 2 && level < 4) {
    oval('#773126', 34, 101, 5)
    oval('#dd782b', 34, 101, 4)
    line('#ffe181', 31, 100, 33, 98, 35, 98, 37, 100)
    b('#572938', 33, 100, 3, 3)
    b('#ffbe56', 33, 100, 2, 2)
    if (level >= 3) {
      for (let i = 0; i < 8; i++) {
        const x = 34 + Math.round(15 * Math.cos((i * Math.PI) / 4)),
          y = 101 + Math.round(19 * Math.sin((i * Math.PI) / 4))
        b('#bb5530', x - 1, y - 1, 3, 3)
        b('#ffda72', x - 1, y - 1, 2, 2)
      }
    }
    plate()
  }
  for (let i = 0; i < Math.min(5, level - 4); i++) {
    const x = 96 + i * 10,
      y = 35 + Math.round(3 * Math.sin((i * Math.PI) / 4))
    line('#704028', x, y - 6, x, y)
    b('#b45b23', x - 2, y - 1, 5, 4)
    b('#ffaf2b', x - 1, y - 1, 3, 3)
    b('#ffffbc', x - 1, y, 2, 2)
  }
  plate()
  for (let i = 0; i < Math.min(stitches.length, level - 10); i++) {
    const [x, y] = stitches[i]
    b('#713928', x - 1, y, 3, 2)
    b('#e7973e', x, y - 1, 1, 3)
    b('#ffcc5f', x - 1, y, 3)
    b('#fff3a1', x, y - 1, 1, 2)
  }
  if (level >= 20) {
    line('#ffd379', 15, 52, 19, 47, 24, 52, 19, 57, 15, 52)
    b('#239da5', 18, 50, 3, 5)
    b('#aceeea', 19, 50, 1, 4)
  }
  plate(null)
  // Rekindling keeps the carriage and brands a new coal into its chest.
  for (let i = 0; i < Math.min(5, journeys); i++) {
    const x = 58 + i * 5
    b('#862022', x - 1, 108, 4, 5)
    b('#ff7322', x, 108, 2, 4)
    b('#ffe577', x, 109, 1, 2)
  }
  plate()
}

export function createWorkshop(clang) {
  const frame = tile(192, 144)
  const ctx = frame.getContext('2d')
  const poses = new Map()
  let wagon, anvil, variant, previous
  let order = null
  function paint(c, state, now, reduced) {
    const age = order ? Math.max(0, now - order.start) : Infinity
    const active = age < (order?.auto ? autoTime : orderTime)
    const level = state.forgeLevel || 1
    const tier = workshopTier(level)
    const pose = smithPose(now, age, reduced, order?.auto)
    const time = reduced ? 0 : now
    const key = [level, state.journeys].join('/')
    const poseKey = pose.clip + pose.i
    // Run the atmosphere at 30 Hz, but never skip a new pose on a fast stroke.
    const snapshot = [key, poseKey, Math.floor(time / 33), active, order?.start, reduced].join('/')
    if (key !== variant) {
      wagon = tile(192, 128, (body) => {
        drawCaravan(body, tier)
        trim(body, level, state.journeys || 0)
      })
      anvil = tile(192, 128, (body) => drawAnvil(body, tier))
      variant = key
    }
    if (active && order.audible) {
      while (order.next < strikeTimes.length && age >= strikeTimes[order.next]) {
        const lag = age - strikeTimes[order.next++]
        if (lag < (reduced ? 160 : 105) && (!reduced || order.next === 1)) clang()
      }
    }
    if (snapshot !== previous) {
      previous = snapshot
      ctx.clearRect(0, 0, 192, 144)
      ctx.save()
      ctx.translate(0, 16)
      ctx.drawImage(wagon, 0, 0)
      drawRigging(ctx, tier, time, Math.max(0, 1 - pose.contact / 280))
      drawHearth(ctx, tier, time, pose)
      if (!poses.has(poseKey))
        poses.set(
          poseKey,
          tile(80, 84, (body) => {
            body.translate(-72, -22)
            drawSmith(body, pose)
          })
        )
      ctx.drawImage(poses.get(poseKey), 72, 22)
      ctx.translate(offset, 0)
      ctx.drawImage(anvil, 0, 0)
      drawBillet(ctx, pose, active ? order.recipe : null)
      drawSparks(ctx, tier, time, pose)
      ctx.restore()
    }
    c.save()
    c.imageSmoothingEnabled = false
    c.drawImage(frame, left, top - 16 * unit, 192 * unit, 144 * unit)
    c.restore()
    return order?.toHero ? age - appraisal : Infinity
  }
  return {
    paint,
    start(item, { auto = false, toHero = false, silent = false } = {}) {
      order = {
        recipe: pattern(item),
        auto,
        start: performance.now(),
        next: 0,
        audible: !auto && !silent,
        toHero,
      }
    },
  }
}
