import { WIDTH, HEIGHT, makeAtlas, landscape } from './atlas.js'
import { drawCrown, knight, opponent } from './sprites.js'
import { sampleMotion, smith, ramp, peak } from './motion.js'

const pigments = {
  normal: '#fff2ca',
  crit: '#ffcc39',
  burn: '#ff8b38',
  reflect: '#b4eaa9',
  frost: '#84f4ff',
}
const biomeSparks = ['#fff1ae', '#a9ff8a', '#b3e2ff', '#ffc66d', '#fe91fe']
const pixel = (x) => Math.round(x / 4) * 4
const envelope = (v) => Math.max(0, Math.min(1, v))

function light(c, x, y, radius, color) {
  const halo = c.createRadialGradient(x, y, 0, x, y, radius)
  halo.addColorStop(0, color)
  halo.addColorStop(1, '#ff922200')
  c.fillStyle = halo
  c.fillRect(x - radius, y - radius, radius * 2, radius * 2)
}

// Ballistic particles. Their positions are a function of elapsed time so
// backgrounding a tab cannot enqueue a backlog of physics steps.
function burst(c, x, y, age, tint, count, size = 6) {
  if (age < 0 || age > 630) return
  const z = age / 630
  c.save()
  c.globalAlpha = 1 - z * z
  for (let i = 0; i < count; i++) {
    const vx = 155 * Math.cos(i * 9.8)
    const vy = 220 + 160 * Math.sin(i * 2.23)
    c.fillStyle = i % 3 ? tint : '#fff8b7'
    c.fillRect(pixel(x + z * vx), pixel(y - z * vy + 310 * z * z), size, size + 3)
  }
  c.restore()
}

function forge(c, atlas, state, t, lastForge) {
  const { contact, crafting } = smith(c, atlas, t, lastForge)
  const flash = peak(contact, -37, 11, 238) * (crafting ? 1 : 0.36)
  const warmth = 0.6 * Math.sin(t / 170) + 0.4 * Math.cos(t / 74)
  const level = state.forgeLevel || 1
  const trophies = Math.min(5, Math.max(0, state.trophies || 0))
  // A low amber flame bed and the hottest cores, with a different rhythm for
  // each tongue of fire. Keep the original stove visible behind it.
  for (let i = 0; i < 7; i++) {
    const flame = Math.round(3 + Math.sin(t / 95 + i) * 2 + Math.cos(t / 75 + i * 2.6))
    const y = 379 - 10 * (i % 2)
    const x = 376 + i * 10
    c.fillStyle = '#ff9222'
    c.fillRect(x, y - flame * 7, 10, 16 + flame * 7)
    c.fillStyle = '#ffda37'
    c.fillRect(x, y - flame * 4, 10, 13 + flame * 4)
    c.fillStyle = '#fff294'
    c.fillRect(x + 2, y + 5 - flame * 2, 7, 11 + flame * 2)
  }
  light(c, 408, 372, 120 + warmth * 13 + Math.min(32, level * 2), '#ff922265')
  light(c, 175, 301, 74 + warmth * 6, '#ffb62d57')
  light(c, 619, 403, 75 + warmth * 10 + 99 * flash, flash > 0.6 ? '#fff784cc' : '#ff961744')
  if (flash > 0) {
    c.save()
    c.globalAlpha = flash
    c.fillStyle = '#fffbce'
    c.fillRect(587, 397, 67, 12)
    c.fillRect(614, 377, 18, 35)
    c.restore()
  }
  if (t) burst(c, 623, 400, contact, '#ffc141', crafting ? 34 : 7, crafting ? 9 : 5)
  // A crosswind carries puffs from the narrow stack across the top of the wagon.
  c.save()
  for (let i = 0; i < 7; i++) {
    const u = (t / 2850 + i / 7) % 1
    const x = pixel(382 - 148 * u * u + Math.sin(u * 8) * 8)
    const y = pixel(40 - 48 * u + 7 * Math.sin(8 * u + 1.5))
    const r = 4 + pixel(12 * u)
    c.fillStyle = i % 2 ? '#8d88a9' : '#b8b5c4'
    c.globalAlpha = 0.3 * Math.sin(Math.PI * Math.pow(u, 0.68))
    c.fillRect(x - r, y - r, 2 * r, r + 7)
    c.fillRect(x - r - 5, y - 4, 2 * r + 10, 8)
    c.fillRect(x - r + 6, y + 4, 2 * r - 4, 5)
  }
  c.restore()
  for (let i = 0; i < 10; i++) {
    const p = (t / 1450 + i * 0.217) % 1
    const x = 402 + Math.sin(4 * p + i * 2) * 32
    c.fillStyle = i % 2 ? '#ffe360' : '#ff9a25'
    c.globalAlpha = 1 - p
    c.fillRect(pixel(x), pixel(360 - p * 124), 6, 8)
  }
  c.globalAlpha = 1
  if (level >= 2) {
    const bulbs = Math.min(9, level)
    for (let j = 0; j < bulbs; j++) {
      const x = 472 + j * 46
      const y = 147 - Math.round(Math.sin(j * 0.26) * 23)
      c.fillStyle = '#351c22'
      c.fillRect(x, y, 17, 17)
      c.fillStyle = '#fdb337'
      c.fillRect(x + 3, y + 3, 11, 11)
      c.fillStyle = '#fff1a2'
      c.fillRect(x + 5, y + 3, 6, 6)
    }
  }
  if (level >= 5) {
    light(c, 830, 354, 79, '#ffcf4199')
    c.fillStyle = '#fff78f'
    c.fillRect(826, 338, 9, 34)
    c.fillRect(814, 350, 33, 9)
  }
  if (level >= 10) {
    light(c, 383, 57, 76, '#ff912270')
    burst(c, 385, 56, (t / 2) % 1010, '#ffa533', 9)
  }
  // Each captured standard is pinned to the front of the teal canopy.
  for (let i = 0; i < trophies; i++) {
    const x = 504 + 75 * i
    const y = [90, 104, 94, 73, 82][i]
    c.fillStyle = '#170f1d'
    c.fillRect(x - 32, y - 6, 64, 62)
    c.fillRect(x - 25, y + 52, 50, 12)
    c.fillRect(x - 14, y + 63, 28, 8)
    c.fillStyle = ['#9b3029', '#206857', '#404882', '#9b4834', '#5e3678'][i]
    c.fillRect(x - 26, y, 52, 48)
    c.fillRect(x - 18, y + 46, 36, 12)
    c.fillRect(x - 9, y + 56, 18, 8)
    c.fillStyle = '#f2b853'
    c.fillRect(x - 29, y, 58, 6)
    drawCrown(c, x, y + 15, 3)
  }
  // Five large standards and one brass rivet per subsequent boss through W140.
  // Rivets are sewn into the first five standards as the road advances.
  for (let i = 0; i < Math.min(23, state.trophies - 5); i++) {
    const slot = i % 5
    const x = 484 + 75 * slot + Math.floor(i / 5) * 9
    const y = [90, 104, 94, 73, 82][slot] + 46
    c.fillStyle = '#ffd45c'
    c.fillRect(x, y, 6, 7)
  }
}

function ambient(c, atlas, state, t) {
  const zone = state.zone || 0
  c.save()
  c.translate(1234, 205)
  c.rotate(Math.sin(t / 526) * 0.035)
  c.drawImage(atlas.flag, -1, -13)
  c.restore()
  // Small distant sparks over the path, sparse enough to leave room for damage.
  c.save()
  for (let i = 0; i < 18; i++) {
    const a = t / (1600 + i * 23) + i * 1.82
    const x = 957 + ((i * 233) % 683) + Math.sin(a * 1.5) * 29
    const y = 55 + ((i * 157) % 487) + Math.cos(a) * 40
    const opacity = Math.max(0, Math.sin(a * 2))
    c.globalAlpha = opacity * 0.74
    c.fillStyle = biomeSparks[zone]
    c.fillRect(pixel(x), pixel(y), 5 + (i % 2) * 3, 5 + (i % 2) * 3)
  }
  c.restore()
}

function shadow(c, x, scale) {
  c.save()
  c.translate(x, 600)
  c.scale(scale, 1)
  c.fillStyle = '#141c20a9'
  c.fillRect(-92, -5, 184, 10)
  c.fillRect(-65, 5, 130, 6)
  c.fillRect(-65, -10, 130, 5)
  c.restore()
}

function dust(c, x, strength, direction) {
  if (strength <= 0) return
  c.save()
  c.globalAlpha *= strength * 0.66
  for (let i = 0; i < 8; i++) {
    const y = 599 - Math.sin(i * 1.82) ** 2 * 25 * strength
    c.fillStyle = i % 2 ? '#cfaf65' : '#fde0a2'
    c.fillRect(pixel(x - direction * (75 + i * 14)), pixel(y), 8 + (i % 3) * 5, 7)
  }
  c.restore()
}

// Composite the hit flash once per silhouette. Applying CSS brightness filters
// to every pixel stroke stalls the frame at the instant a weapon lands.
let flashLayer
function fighter(c, atlas, state, pose, side, t, leave = 0, enter = 0) {
  const hero = side === 'hero'
  const sign = hero ? 1 : -1
  const x = hero ? 1064 : 1418
  const scale = hero ? 1.04 : state.boss && !state.chest ? 1.38 : 1.03
  const stride = pose.shift * sign
  const articulated = hero || /goblin|knight|troll/i.test(state.enemyName)
  c.save()
  const entry = 139 * enter * enter
  c.globalAlpha *= (1 - ramp(leave, 0.38, 1)) * (1 - ramp(enter, 0.34, 1))
  c.translate(pixel(122 * leave + entry), 0)
  shadow(c, x + stride, state.chest && !hero ? 0.83 : scale)
  dust(c, x + stride, pose.dust, sign)
  const dip = articulated || state.chest ? 0 : Math.round(Math.sin(t / 219) * 1.3) * 3
  const fall = 42 * Math.sin(leave * Math.PI) + 27 * Math.sin(enter * Math.PI)
  c.translate(pixel(x + stride), 601 - pixel(pose.hop + fall) + dip)
  c.scale(scale, scale)
  c.rotate((articulated ? 0 : pose.tilt * sign) + leave * 0.98 + enter * 0.23)
  c.translate(-x, -601)
  function draw(body) {
    if (hero) knight(body, atlas, state, pose, t)
    else opponent(body, atlas, state, t, pose)
  }
  if (pose.flash) {
    if (!flashLayer) {
      const canvas = document.createElement('canvas')
      canvas.width = 660
      canvas.height = 480
      flashLayer = canvas.getContext('2d')
    }
    const body = flashLayer
    const left = x - 330
    body.clearRect(0, 0, 660, 480)
    body.save()
    body.translate(-left, -228)
    draw(body)
    body.restore()
    body.save()
    body.globalCompositeOperation = 'source-atop'
    body.fillStyle = '#fff2ba66'
    body.fillRect(0, 0, 660, 480)
    body.restore()
    c.drawImage(body.canvas, left, 228)
  } else draw(c)
  c.restore()
}

function contactFlash(c, e, age) {
  if (age > 219 || e.kind === 'burn' || e.kind === 'reflect') return
  const p = age / 219
  const x = e.side === 'hero' ? 1139 : 1366
  const color = e.side === 'hero' ? '#ff9e6a' : e.kind === 'frost' ? '#99ebff' : '#fff5b9'
  const r = e.heavy || e.kind === 'crit' ? 78 : 48
  c.save()
  c.globalAlpha = (1 - p) ** 1.5
  c.translate(x, 493)
  for (let a = 0; a < 6; a++) {
    c.rotate(Math.PI / 3)
    c.fillStyle = a % 2 ? color : '#fffeda'
    for (let j = 0; j < 6; j++) {
      const w = 12 - j * 2
      c.fillRect(-w, 1 + (j * r * (0.8 + p)) / 6, 2 * w, 12)
    }
  }
  c.restore()
}

// Elemental hits have different silhouettes, so a tick of burn, a reflected
// attack, and a regular sword swing can be distinguished without reading color.
function impact(c, kind, age, color) {
  if (age > 460 || !['frost', 'burn', 'reflect'].includes(kind)) return
  c.save()
  const p = age / 460
  c.globalAlpha = Math.sin(p * Math.PI)
  if (kind === 'frost') {
    for (let j = -2; j <= 2; j++) {
      const x = 1422 + j * 32
      const h = (j % 2 ? 53 : 75) * Math.sin(p * Math.PI)
      for (let k = 0; k < 6; k++) {
        c.fillStyle = color
        c.fillRect(x + k * 2, 599 - (h * k) / 6, 24 - k * 4, 12)
        c.fillStyle = '#ffffff'
        c.fillRect(x + k * 2, 599 - (h * k) / 6, 5, 12)
      }
    }
  } else if (kind === 'burn') {
    for (let j = -2; j <= 2; j++) {
      const x = 1421 + j * 24
      const y = 535 - pixel((j % 2 ? 99 : 59) * p)
      c.fillStyle = '#fb5219'
      c.fillRect(x, y, 24, 29)
      c.fillRect(x + 8, y - 15, 10, 17)
      c.fillStyle = '#ffbd29'
      c.fillRect(x + 5, y + 7, 14, 22)
      c.fillStyle = '#fff991'
      c.fillRect(x + 10, y + 12, 6, 17)
    }
  } else {
    c.fillStyle = color
    const x = 1110 + pixel((1 - Math.pow(1 - p, 3)) * 265)
    for (let j = 0; j < 3; j++) {
      for (let k = -3; k <= 3; k++) {
        c.fillRect(x - j * 28 - Math.abs(k) * 10, 497 + k * 13, 11, 16)
      }
    }
  }
  c.restore()
}

function damage(c, e, t, small, reduced) {
  const age = t - e.start
  if (age < 0) return
  const hero = e.side === 'hero'
  const color = e.kind === 'normal' && hero ? '#ff9874' : pigments[e.kind] || pigments.normal
  const big = e.kind === 'crit'
  const x = hero ? 1070 : 1428
  const y = hero ? 386 : 320
  const p = age / 955
  if (!reduced) contactFlash(c, e, age)
  if (!reduced && !hero) impact(c, e.kind, age, color)
  if (!reduced) burst(c, hero ? 1130 : 1365, 503, age, big ? '#ffbc20' : color, big ? 23 : 11)
  c.save()
  c.globalAlpha = envelope(3 * (1 - p))
  c.translate(x + e.dx, reduced ? y : pixel(y - 113 * (1 - Math.pow(1 - p, 2))))
  const size = (small ? 79 : 55) + (big ? 19 : 0)
  c.font = 'bold ' + size + 'px monospace'
  c.textAlign = 'center'
  c.lineJoin = 'round'
  c.lineWidth = 13
  c.strokeStyle = '#130f19'
  c.fillStyle = color
  c.strokeText(e.label, 0, 0)
  c.fillText(e.label, 0, 0)
  c.restore()
}

export function initScene(canvas) {
  const c = canvas.getContext('2d', { alpha: false })
  const source = new Image()
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)')
  const events = []
  let state = { zone: 0, gear: {}, enemyName: 'Goblin' }
  let atlas, field, biome
  let lastForge = -Infinity
  let lastVictory = -Infinity
  let fallen = null
  let spawnTime = -Infinity
  let lastFrame = -Infinity
  let lastResizeWidth = 0
  let lastDpr = 0
  let stopped = false
  let raf
  function frame(now) {
    if (stopped) return
    raf = requestAnimationFrame(frame)
    if (!atlas || now - lastFrame < (reduce.matches ? 110 : 15)) return
    lastFrame = now
    if (!field || biome !== state.zone) {
      biome = state.zone || 0
      field = landscape(source, biome)
    }
    const width = canvas.clientWidth || WIDTH
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    if (lastResizeWidth !== width || dpr !== lastDpr) {
      lastResizeWidth = width
      lastDpr = dpr
      canvas.width = Math.min(WIDTH, Math.round(width * dpr))
      canvas.height = Math.round(canvas.width / 2)
      c.setTransform(canvas.width / WIDTH, 0, 0, canvas.height / HEIGHT, 0, 0)
      c.imageSmoothingEnabled = true
      c.imageSmoothingQuality = 'medium'
    }
    while (events.length && now - events[0].start > 980) events.shift()
    const t = reduce.matches ? 0 : now
    c.drawImage(field, 0, 0)
    ambient(c, atlas, state, t)
    forge(c, atlas, state, t, reduce.matches ? -Infinity : lastForge)
    const poses = sampleMotion(state, events, now, reduce.matches)
    fighter(c, atlas, state, poses.hero, 'hero', t)
    // Resolve a killing blow on the defeated sprite, even though the underlying
    // combat loop has already selected the next opponent synchronously.
    const age = fallen ? now - fallen.start : Infinity
    if (age >= 475 || reduce.matches) fallen = null
    if (fallen && age < 263) {
      fighter(c, atlas, fallen.state, poses.enemy, 'enemy', now, envelope((age - 61) / 202))
    }
    if (!fallen || age >= 176) {
      const enter = reduce.matches
        ? 0
        : fallen
          ? 1 - ramp(age, 176, 475)
          : 1 - ramp(now - spawnTime, 0, 285)
      fighter(c, atlas, state, poses.enemy, 'enemy', t, 0, enter)
    }
    if (fallen && age > 290) dust(c, 1424, peak(age, 298, 414, 475), -1)
    if (!reduce.matches) {
      const smithing = now - lastForge
      if (smithing > 260 && smithing < 810) {
        const p = (smithing - 260) / 550
        const x = 618 + 544 * p
        const y = 406 + 108 * p - 170 * Math.sin(Math.PI * p)
        light(c, x, y, 46, '#ff99239f')
        for (let j = 0; j < 6; j++) {
          const u = p - j * 0.022
          c.fillStyle = j < 2 ? '#fffacc' : '#ffb838'
          c.fillRect(
            pixel(618 + 544 * u),
            pixel(406 + 108 * u - 170 * Math.sin(Math.PI * u)),
            14 - j * 2,
            14 - j * 2
          )
        }
      }
      burst(c, 1132, 516, smithing - 797, '#ffd556', 16, 7)
      burst(c, 1370, 439, now - lastVictory, '#ffd556', 28, 10)
      burst(c, 525, 202, now - lastVictory - 180, '#ffd556', 22, 9)
    }
    for (const e of events) damage(c, e, now, width < 550, reduce.matches)
  }
  source.onload = () => {
    if (stopped) return
    atlas = makeAtlas(source)
    frame(performance.now())
  }
  source.src = new URL('../../assets/emberbound.png', import.meta.url).href
  return {
    update(next) {
      // On a wave transition the defeated guard finishes its fall first.
      if (next.boss && !state.boss && !fallen) spawnTime = performance.now()
      state = { ...state, ...next }
    },
    hit(side, amount, kind = 'normal') {
      const start = performance.now()
      const n = events.filter((e) => e.side === side && start - e.start < 445).length
      const label = typeof amount === 'number' ? '−' + Math.round(Math.abs(amount)) : String(amount)
      if (events.length >= 12) events.shift()
      events.push({
        start,
        side,
        label,
        kind,
        heavy: side === 'hero' && state.boss,
        dx: n === 0 ? 0 : n % 2 ? 150 : -150,
      })
    },
    defeat() {
      fallen = { state, start: performance.now() }
    },
    forge() {
      lastForge = performance.now()
    },
    win() {
      lastVictory = performance.now()
    },
    destroy() {
      stopped = true
      cancelAnimationFrame(raf)
    },
  }
}
