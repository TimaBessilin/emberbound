// All effects use the same single-pixel grid as the wagon. Nothing is
// advanced on draw, so reversing the film or seeking to impact is lossless.
import { bench } from '../workshop.js'

const tau = 2 * Math.PI
const phase = (n) => n - Math.floor(n)
const clamp = (x) => Math.max(0, Math.min(1, x))
const mix = (a, b, u) => a + (b - a) * u
const round = Math.round

function light(c, x, y, radius, color, opacity) {
  const g = c.createRadialGradient(x, y, 0, x, y, radius)
  g.addColorStop(0, color)
  g.addColorStop(1, '#ff701000')
  c.save()
  c.globalAlpha *= opacity
  c.fillStyle = g
  c.fillRect(x - radius, y - radius, radius * 2, radius * 2)
  c.restore()
}

// The upper stave takes its time to lift, then drives down on the red
// leather pleats. A short dwell gives the air time to reach the fire.
function bellows(c, open, level) {
  const { b, line, poly, plate } = bench(c, 1)
  const top = 72 - round(open * 7)
  const mid = round((top + 80) / 2)
  const trim = level > 1 ? '#e59640' : '#ab6951'
  // Banded copper tuyere fed into the left wall.
  b('#663333', 64, 74, 9, 4)
  b('#b95732', 66, 74, 6)
  b('#f89345', 68, 75, 5)
  b('#863527', 69, 73, 2, 6)
  b('#ffb75e', 70, 73, 1, 4)
  plate()
  // The jaws pivot about the brass pin at (65,76).
  poly('#4b1b28', 49, top + 1, 65, 75, 65, 78, 51, 81, 49, 80, 50, mid + 1, 49, mid)
  poly('#992430', 49, top + 2, 54, top + 3, 61, 76, 55, 78, 49, 80, 50, mid)
  line('#481726', 49, mid, 63, 76)
  line('#f36b30', 49, mid - 1, 53, mid - 1, 60, 75)
  line('#d23b1e', 50, mid + 1, 54, mid + 1, 61, 77)
  line('#ff9943', 49, mid - 1, 51, mid - 1)
  line('#48202b', 55, top + 3, 55, 79)
  line(trim, 56, top + 4, 56, 79)
  if (level > 1) line('#ffbd55', 57, top + 5, 57, mid)
  // Fixed stave and the curved lifting handle.
  poly('#5a3026', 45, 81, 51, 79, 65, 77, 65, 79, 51, 82, 45, 82)
  line('#b55c31', 45, 81, 51, 79, 65, 77)
  line('#ffa453', 56, 78, 65, 77)
  poly('#562b25', 45, top - 1, 51, top - 1, 65, 74, 65, 76, 51, top + 2, 45, top + 1)
  line('#bd6a31', 45, top, 51, top, 65, 75)
  line('#f1a256', 47, top - 1, 51, top - 1, 65, 74)
  for (const y of [top - 1, 80]) {
    b('#52232b', 49, y, 3, 3)
    b(trim, 50, y, 2, 2)
    b('#ffda82', 51, y)
  }
  b('#492128', 63, 73, 4, 6)
  b(trim, 64, 74, 3, 4)
  b('#ffb652', 65, 74, 2, 2)
  b('#ffeb91', 66, 74)
  b('#662531', 65, 76)
  plate('#160f1b')
}

// Keys for one tongue of flame. Height, curling waist and wandering tip.
// The outer vermilion rim, gold middle and pale core travel together.
const tongues = [
  [11, -1, 0],
  [13, 0, 2],
  [15, 1, 2],
  [13, 2, 0],
  [10, 1, -1],
  [8, 0, -1],
  [9, -1, -2],
  [10, -2, -1],
]
const bed = [
  [76, 0, 0.64],
  [79, 3, 0.82],
  [82, 6, 1],
  [86, 1, 0.9],
  [89, 4, 0.68],
]
const flameInk = ['#611922', '#8a241a', '#dd3513', '#ff6610', '#ff9c11', '#ffca25', '#ffec64', '#fffee7']
function flameCell(frame, boost) {
  const pixels = new Uint8Array(18 * 18)
  for (const [base, offset, scale] of bed) {
    const [h, sway, tip] = tongues[(frame + offset) % tongues.length]
    const height = round((h + boost) * scale)
    for (let j = 0; j < height; j++) {
      const u = j / height
      const center = base + (u < 0.55 ? mix(0, sway, u / 0.55) : mix(sway, tip, (u - 0.55) / 0.45))
      const width = 0.5 + 3.85 * (1 - u) * scale
      for (let x = 74; x < 92; x++) {
        const d = Math.abs(x - center)
        const k = j * 18 + x - 74
        if (d > width) continue
        const core = 1 - (d / width) ** 2
        const ink = 2 + Math.min(5, round((1 - u) * (2 + 4.5 * core) + core * u))
        pixels[k] = Math.max(pixels[k], ink)
      }
    }
  }
  // Flatten to horizontal swatches. Gaps show the shaded back of the stove.
  const runs = []
  for (let i = 0; i < pixels.length; ) {
    const start = i
    const ink = pixels[i++]
    while (i % 18 && pixels[i] === ink) i++
    runs.push([74 + (start % 18), 79 - Math.floor(start / 18), i - start, ink])
  }
  return runs
}
const cels = Array.from({ length: 4 }, (_, boost) => tongues.map((_, frame) => flameCell(frame, boost)))

function fire(c, t, boost, pulse) {
  const frame = Math.floor(t / 100) % 8
  for (const [x, y, w, ink] of cels[boost][frame]) {
    if (!ink && y < 65) continue
    c.fillStyle = flameInk[ink || (y === 67 || y === 72 ? 0 : 1)]
    c.fillRect(x, y, w, 1)
  }
  // Dark clinker faces at the front, hot seams underneath.
  c.fillStyle = '#d2390c'
  c.fillRect(74, 79, 18, 1)
  for (let i = 0; i < 6; i++) {
    const x = 74 + i * 3,
      y = 78 + ((i * 7) % 3 === 1 ? 1 : 0)
    c.fillStyle = '#651921'
    c.fillRect(x, y, 3, 2)
    c.fillStyle = '#3b1921'
    c.fillRect(x, y + 1, 2, 1)
    c.fillStyle = (i + frame) % 4 === 1 ? '#ffe059' : '#ff7815'
    c.fillRect(x + 1, y, 2, 1)
  }
  light(c, 82, 74, 24 + round(5 * pulse), '#ff8c16', 0.27 + 0.25 * pulse)
  // Detached tips and motes carry hot fragments across the brick arch.
  for (let i = 0; i < 6 + boost; i++) {
    const p = phase(t / (i % 2 ? 800 : 1200) + i * 0.373)
    const x = round(76 + ((i * 7) % 15) + 2 * Math.sin(tau * p + i) - p * p * 4)
    const y = 73 - round((20 + ((i * 11) % 17)) * p)
    c.fillStyle = p < 0.48 ? '#fff286' : p < 0.75 ? '#ffb524' : '#e2581a'
    if (p < 0.89) c.fillRect(x, y, 1, p < 0.46 ? 2 : 1)
  }
}

// Rounded, stair-stepped rolls with a denser underside. The column opens
// into a trailing wisp as the wind catches each roll.
function flue(c, t, level, pulse) {
  const phaseTime = phase(t / 2400)
  const amount = 0.82 + 0.15 * (level - 1)
  c.fillStyle = '#f67621'
  c.fillRect(74, 8, 6, 1)
  if (level > 1) light(c, 77, 8, 10 + level, '#ffa023', 0.22 + 0.18 * pulse)
  for (let i = 7; i >= 0; i--) {
    const p = (i + phase(8 * phaseTime)) / 8
    const x = 77 - round(35 * p * p - Math.sin(p * 9) * 2)
    const y = 7 - round(19 * p + Math.sin(p * 7) * 1.75)
    const w = 2 + round(p * 5 + 1.1 * Math.sin(14 * p) ** 2)
    const a = amount * clamp(9 * p) * (1 - p ** 1.5)
    c.save()
    const alpha = c.globalAlpha
    c.globalAlpha = alpha * 0.55 * a
    c.fillStyle = p < 0.2 ? '#cd9170' : '#846e80'
    c.fillRect(x - w + 2, y - 2, w * 2 - 2, 1)
    c.fillRect(x - w + 1, y - 1, w * 2, 1)
    c.fillRect(x - w, y, w * 2, 2)
    c.fillRect(x - w + 1, y + 2, w + 1, 1)
    c.globalAlpha = alpha * 0.4 * a
    c.fillStyle = p < 0.2 ? '#ebaf87' : '#b0a1b6'
    c.fillRect(x - w + 1, y - 4, w + 2, 3)
    c.fillRect(x - w - 1, y - 2, w * 2 - 2, 3)
    c.fillRect(x - w - 2, y, 4, 2)
    c.restore()
  }
  for (let n = 0; n < level * 2; n++) {
    const p = phase(t / 1200 + n * 0.347)
    const x = 77 + round(Math.sin(6 * p + n * 2) * 3 - 16 * p * p)
    const y = 7 - round(p * 21)
    if (p < 0.78) {
      c.fillStyle = p < 0.26 ? '#ffdd61' : '#f27221'
      c.fillRect(x, y, 1, 1)
    }
  }
}

export function drawHearth(c, level, t, pose) {
  t = ((t % 4800) + 4800) % 4800
  const heat = clamp(pose.heat ?? 0)
  const cycle = phase(t / 1600)
  const open = clamp(Math.min(cycle / 0.58, (0.8 - cycle) / 0.22))
  const air = clamp(1 - Math.abs(cycle - 0.79) * 5)
  const power = heat * 0.4 + air * 0.45 + 0.07 * (level - 1)
  const flicker = Math.sin((tau * t) / 400) * 0.06 + Math.sin((tau * t) / 600) * 0.08
  c.save()
  bellows(c, open, level)
  light(c, 35, 60, 17, '#ffbe39', 0.42 + flicker)
  if (level >= 2) light(c, 176, 53, 12, '#ffc139', 0.35 - flicker * 0.7)
  fire(c, t, round(3 * power), clamp(power + flicker))
  flue(c, t, level, clamp(power + flicker))
  c.restore()
}

// Velocity in px/s and burn time in ms. Flat flakes peel along the blade,
// while smaller filings arc up and fall back through the fan.
const jets = [
  [121, -58, 355],
  [-99, -56, 320],
  [62, -105, 410],
  [-32, -118, 385],
  [73, 4, 252],
  [-68, 11, 250],
  [14, -100, 370],
  [82, -75, 440],
  [-78, -71, 336],
  [44, -25, 235],
  [-46, -38, 285],
  [94, -107, 460],
  [108, -12, 345],
  [-95, -18, 315],
  [40, -132, 460],
  [-66, -110, 395],
  [14, -48, 310],
  [63, -58, 272],
  [-38, -83, 440],
  [125, -80, 366],
]

function fleck(c, x, y, col) {
  c.fillStyle = col
  c.fillRect(round(x), round(y), 1, 1)
}

export function drawSparks(c, level, t, pose) {
  const age = pose.contact
  if (!(age >= 0 && age < 500)) return
  const heavy = pose.clip === 'heavy'
  const flash = clamp(1 - age / (heavy ? 245 : 170)) ** 2
  const count = (heavy ? 16 : 8) + 2 * (level - 1)
  c.save()
  light(c, 124, 79, heavy ? 37 : 29, '#ffc452', flash * 0.61)
  if (age < 100) {
    const size = round((1 - age / 100) * (heavy ? 9 : 6))
    c.fillStyle = '#ffdc42'
    c.fillRect(124 - size, 78, 2 * size + 1, 3)
    c.fillRect(123, 79 - size, 3, size + 4)
    c.fillStyle = '#fffbc9'
    c.fillRect(122, 78, 5, 3)
    c.fillRect(124 - size - 3, 79, 2 * size + 7, 1)
    c.fillRect(124, 77 - size, 1, 2 * size + 3)
  }
  for (let i = 0; i < count; i++) {
    const [vx, vy, life] = jets[i]
    const ms = age - (i % 5) * 7
    if (ms < 0 || ms > life) continue
    const p = ms / life
    const x = 124 + (i % 3) - 1
    const k = heavy ? 1 : 0.77
    for (let n = round(7 * (1 - p)); n >= 0; n--) {
      const s = Math.max(0, ms - 6 * n) / 1000
      const color = p > 0.78 || n > 4 ? '#f06719' : n > 1 || p > 0.5 ? '#ffb226' : '#fff698'
      fleck(c, x + vx * s * k, 79 + vy * s * k + 130 * s * s, color)
    }
  }
  c.restore()
}
