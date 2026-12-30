import { createSkillEffects, createSkillPainter } from './skills/live.js'
import { WIDTH, HEIGHT } from './atlas.js'
import { createLandscape } from './island.js'
import { paintKnight } from './knights/roster.js'
import { combatPose, swing } from './knights/timing.js'
import { paintFoe } from './foes/roster.js'
import { newEncounter, contact, foePose, crossing } from './foes/timing.js'
import { drawCrown } from './sprites.js'
import { createWorkshop, anvilPoint } from './forge/live.js'
import { ramp, peak } from './motion.js'

const pigments = {
  normal: '#fff2ca',
  crit: '#ffcc39',
  burn: '#ff8b38',
  reflect: '#b4eaa9',
  frost: '#84f4ff',
  spirit: '#e8bcff',
  imprint: '#ffc371',
  drain: '#dd97ff',
  block: '#ffe8ac',
  dodge: '#99ffe1',
}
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

// A seal disappears as soon as fire or a reflected hit breaks it. Anchor
// the remaining ones to the moving caster, even with motion disabled.
// Blood telegraphs use the same counters as the next attack. Keep these
// behind the boss so its silhouette and the equipped weapon stay legible.
function bloodBackdrop(c, move, pose, now, reduced) {
  const x = pixel(1418 - pose.shift)
  const time = reduced ? 0 : now
  if (move.guards) {
    for (let i = move.guards - 1; i >= 0; i--) {
      const frame = (Math.floor(time / 145) + i * 3) % 8
      paintFoe(c, 'Goblin', { clip: 'idle', frame }, 1548 + i * 49, 598 - (i % 2) * 35, 3)
    }
  } else if (move.heat) {
    light(c, x, 460, 195 + move.heat * 13, '#ff5012aa')
    for (let i = 0; i < 13 + 3 * move.heat; i++) {
      const z = (time / (800 + (i % 5) * 100) + i * 0.381) % 1
      const xx = pixel(x + Math.sin(i * 9) * 185 + 42 * z)
      const yy = pixel(590 - z * (300 + (i % 3) * 45))
      c.fillStyle = z < 0.6 ? '#ffb02d' : '#ed4822'
      c.fillRect(xx, yy, 6, z < 0.5 ? 16 : 8)
    }
  } else if (move.id === 'wyvern' && move.label === move.blood.name) {
    for (let i = 0; i < 3; i++) {
      const phase = time / 195 + i * 2
      for (let j = 0; j < 16; j++) {
        const a = phase - j * 0.065
        c.fillStyle = j < 4 ? '#ddffff' : '#6bd6ff99'
        c.fillRect(pixel(x + Math.sin(a) * 190), pixel(405 - pose.hop + i * 58 + Math.cos(a) * 54), 12, 5)
      }
    }
  }
}

function bossEffects(c, move, pose, last, now, reduced) {
  if (move.id === 'lord') {
    for (let i = 0; i < move.seals; i++) {
      const x = pixel(1418 - pose.shift + (i - 1) * 48)
      const bob = reduced ? 0 : Math.sin(now / 320 + i) * 8
      const y = pixel(142 - pose.hop + (i === 1 ? -16 : 0) + bob)
      light(c, x, y, 44, move.danger ? '#ff66ffea' : '#a653ffae')
      for (let row = -3; row <= 3; row++) {
        const w = 4 - Math.abs(row)
        c.fillStyle = '#291235'
        c.fillRect(x - w * 4 - 4, y + row * 6 - 4, w * 8 + 8, 12)
      }
      for (let row = -3; row <= 3; row++) {
        const w = 4 - Math.abs(row)
        c.fillStyle = move.danger ? '#ffabf9' : '#cd9aff'
        c.fillRect(x - w * 4, y + row * 6, w * 8, 6)
      }
      c.fillStyle = '#632899'
      c.fillRect(x - 4, y - 9, 8, 22)
    }
  }
  if (reduced || !last?.move?.danger) return
  const t = now - last.start
  if (move.id === 'troll' && t < 600) {
    for (let i = 0; i < 4; i++) burst(c, 1280 - i * 65, 602, t - i * 54, '#91c6dc', 6, 10)
  }
  if (move.id === 'king' || move.id === 'knight') burst(c, 1190, 464, t, '#ff9944', 15, 8)
}

function standards(c, state) {
  const trophies = Math.min(5, Math.max(0, state.trophies || 0))
  c.save()
  c.translate(22, 30)
  c.scale(0.95, 0.95)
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
function fighter(c, state, pose, side, leave = 0, enter = 0, retreat = false) {
  const hero = side === 'hero'
  const sign = hero ? 1 : -1
  const x = hero ? 1064 : 1418
  const stride = pose.shift * sign
  const shade = hero ? 1 : state.boss ? 1.24 : state.enemyName === 'Bat' ? 0.55 : 1
  c.save()
  const entry = 139 * enter * enter
  c.globalAlpha *= (1 - ramp(leave, 0.38, 1)) * (1 - ramp(enter, 0.34, 1))
  c.translate(pixel((retreat ? 201 : 122) * leave + entry), 0)
  shadow(c, x + stride, shade)
  dust(c, x + stride, pose.dust, sign)
  const fall = (retreat ? 0 : 42) * Math.sin(leave * Math.PI) + 27 * Math.sin(enter * Math.PI)
  c.translate(pixel(x + stride), 601 - pixel(pose.hop + fall))
  c.rotate((retreat ? 0 : leave * 0.98) + enter * 0.23)
  c.translate(-x, -601)
  function draw(body) {
    if (hero) paintKnight(body, state.heroClass, state.gear, pose, x, 602)
    else paintFoe(body, state.enemyName, pose, x, 602, state.boss ? 6 : 5)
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
  if (age > 219 || ['burn', 'reflect', 'dodge', 'spirit'].includes(e.kind)) return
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

function damage(c, e, t, small, reduced, fx) {
  const age = t - e.start
  if (age < 0) return
  const hero = e.side === 'hero'
  const color = e.kind === 'normal' && hero ? '#ff9874' : pigments[e.kind] || pigments.normal
  const big = e.kind === 'crit'
  const x = hero ? 1070 : 1428
  const overhead = fx?.layers.some(({ id }) => hero
    ? id === 'dk_s3c' || id === 'rogue_base' || id === 'deathknight_passive'
    : id === 'rogue_s2r' || id === 'rogue_s3r')
  const y = e.kind === 'imprint' ? 172 : overhead ? (hero ? 183 : 228) : hero ? 342 : 320
  const p = age / 955
  if (!reduced && e.kind !== 'imprint') contactFlash(c, e, age)
  if (!reduced && !hero) impact(c, e.kind, age, color)
  if (!reduced) burst(c, hero ? 1130 : 1365, 503, age, big ? '#ffbc20' : color, big ? 23 : 11)
  c.save()
  c.globalAlpha = envelope(3 * (1 - p))
  c.translate(x + e.dx, reduced ? y : pixel(y - 113 * (1 - Math.pow(1 - p, 2))))
  const size = e.kind === 'imprint' ? (small ? 58 : 41) : (small ? 79 : 55) + (big ? 19 : 0)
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

export function initScene(canvas, backdrop, clang = () => {}) {
  const c = canvas.getContext('2d')
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)')
  const events = []
  let state = { zone: 0, gear: {}, enemyName: 'Goblin' }
  const landscape = createLandscape(backdrop, canvas.parentElement)
  // Overscan keeps chimney smoke and the hanging roots inside the canvas.
  const overscan = 110
  const fullHeight = HEIGHT + 2 * overscan
  canvas.style.height = (fullHeight / HEIGHT * 100) + '%'
  // Float the rock just above the health meters, including the longest fall.
  canvas.style.top = (-(overscan + 66) / HEIGHT * 100) + '%'
  let strikeCount = 0, lastStrike
  const workshop = createWorkshop(clang)
  const effects = createSkillEffects()
  const paintSkills = createSkillPainter()
  let lastVictory = -Infinity
  let departing = null
  let foe = newEncounter(false, performance.now())
  let spawnTime = -Infinity
  let lastFrame = -Infinity
  let lastResizeWidth = 0
  let lastDpr = 0
  let stopped = false
  let raf
  function frame(now) {
    if (stopped) return
    raf = requestAnimationFrame(frame)
    if (now - lastFrame < (reduce.matches ? 110 : 15)) return
    lastFrame = now
    const width = canvas.clientWidth || WIDTH
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    if (lastResizeWidth !== width || dpr !== lastDpr) {
      lastResizeWidth = width
      lastDpr = dpr
      canvas.width = Math.min(WIDTH, Math.round(width * dpr))
      canvas.height = Math.round(canvas.width * fullHeight / WIDTH)
      c.setTransform(canvas.width / WIDTH, 0, 0, canvas.height / fullHeight, 0, canvas.height * overscan / fullHeight)
      c.imageSmoothingEnabled = true
      c.imageSmoothingQuality = 'medium'
    }
    while (events.length && now - events[0].start > 980) events.shift()
    c.clearRect(0, -overscan, WIDTH, fullHeight)
    landscape.behind(c, state.zone, now, reduce.matches)
    const transfer = workshop.paint(c, state, now, reduce.matches)
    standards(c, state)
    const clock = state.playerClock?.() || {}
    const hurt = events.findLast(e => e.side === 'hero' && e.kind !== 'imprint')
    const knightPose = combatPose({
      ...clock, now, last: lastStrike, hurt, reduced: reduce.matches,
      next: swing(state.gear.leftHand?.unique, strikeCount + 1, clock.combo)
    })
    const reacting = knightPose.clip === 'hurt'
    const dodge = reacting && hurt?.kind === 'dodge'
    // A death (or a lost challenge) replaces the opponent synchronously.
    // Finish that actor's movement on its own clock, never the next wave's.
    const age = departing ? Math.max(0, now - departing.start) : Infinity
    if (age >= 475 || reduce.matches || foe.hurt) departing = null
    const leaving = departing && age < 263
    const enemyClock = state.enemyClock?.()
    const encounter = leaving ? departing.state.encounterId : state.encounterId
    const fx = effects.sample(now, state.skills, encounter, reduce.matches, enemyClock?.until)
    const incoming = foePose(foe, now, enemyClock, reduce.matches)
    const target = leaving ? foePose(departing.foe, now) : incoming
    const boss = leaving ? departing.state.boss : state.boss
    const [stride, closing] = crossing(knightPose.advance * (boss ? 0.86 : 1), target.shift, boss)
    // Meet the guard at its rim, rather than running through it.
    target.shift = fx?.layers.some(layer => layer.guard && layer.hit < 220) ? Math.min(closing, 32) : closing
    const pain = !reduce.matches && hurt ? Math.max(0, now - hurt.start) : Infinity
    const recoil = reacting ? peak(pain, 8, 78, hurt?.heavy ? 395 : 277) : 0
    const hero = {
      ...knightPose,
      shift: stride - recoil * (dodge ? 86 : hurt?.kind === 'block' ? 6 : 26),
      hop: recoil * (dodge ? 38 : 6),
      dust: stride > 55 ? .8 : 0,
      flash: hurt?.kind !== 'dodge' && pain < 86
    }
    // A spell can lift an idle weapon, never interrupt a real windup or impact.
    if (hero.clip === 'idle' && fx?.lift < 450) {
      hero.clip = 'heavy'
      hero.frame = [0,1,2,3,4,3,2,1,0][Math.floor(fx.lift / 50)]
    }
    if (fx?.revive < 620) hero.hop += 34 * peak(fx.revive, 90, 295, 620)
    paintSkills(c, fx, hero, target, true)
    if (fx?.trail < 260) {
      c.save()
      for (const offset of [.34, .67]) {
        c.globalAlpha = offset * .5 * (1 - fx.trail / 260)
        fighter(c, state, { ...hero, flash: false, dust: 0, shift: hero.shift * offset }, 'hero')
      }
      c.restore()
    }
    fighter(c, state, hero, 'hero')
    if (leaving) {
      fighter(c, departing.state, target, 'enemy', envelope((age-61)/202), 0, departing.retreat)
    }
    if (!departing || age >= 176) {
      const enter = reduce.matches || foe.hurt
        ? 0
        : departing
          ? 1 - ramp(age, 176, 475)
          : 1 - ramp(now - spawnTime, 0, 285)
      if (!leaving && !enter && enemyClock?.move?.blood)
        bloodBackdrop(c, enemyClock.move, incoming, now, reduce.matches)
      fighter(c, state, incoming, 'enemy', 0, enter)
      if (!leaving && now - foe.recovered < 460) {
        const t = reduce.matches ? 0.5 : (now - foe.recovered) / 460
        const tint = enemyClock?.move?.id === 'lord' ? '#ff9de2' : '#86ffd1'
        for (const dx of [-1, 1]) {
          const x = pixel(1418 - incoming.shift + dx * 115)
          const y = pixel(542 - t * 122 + dx * 14)
          light(c, x, y, 46, tint + 'ab')
          c.fillStyle = tint
          c.fillRect(x - 16, y - 5, 32, 10)
          c.fillRect(x - 5, y - 16, 10, 32)
        }
      }
      if (!leaving && !enter && enemyClock?.move)
        bossEffects(c, enemyClock.move, incoming, foe.last, now, reduce.matches)
    }
    if (departing && age > 290) dust(c, 1424, peak(age, 298, 414, 475), -1)
    paintSkills(c, fx, hero, target, false)
    landscape.front(c)
    if (!reduce.matches) {
      if (transfer > 0 && transfer < 430) {
        const p = transfer / 430
        const [startX, startY] = anvilPoint
        const x = startX + (1132 - startX) * p
        const y = startY - 104 + (620 - startY) * p - 135 * Math.sin(Math.PI * p)
        light(c, x, y, 46, '#ff99239f')
        for (let j = 0; j < 6; j++) {
          const u = p - j * 0.022
          c.fillStyle = j < 2 ? '#fffacc' : '#ffb838'
          c.fillRect(
            pixel(startX + (1132 - startX) * u),
            pixel(startY - 104 + (620 - startY) * u - 135 * Math.sin(Math.PI * u)),
            14 - j * 2,
            14 - j * 2
          )
        }
      }
      burst(c, 1132, 516, transfer - 430, '#ffd556', 16, 7)
      burst(c, 1370, 439, now - lastVictory, '#ffd556', 28, 10)
      burst(c, 525, 202, now - lastVictory - 180, '#ffd556', 22, 9)
    }
    for (const e of events) damage(c, e, now, width < 550, reduce.matches, fx)
  }
  raf = requestAnimationFrame(frame)
  return {
    skill: effects.cue,
    resetSkills: effects.reset,
    strike(weapon, combo, interval) {
      lastStrike = {start: performance.now(), clip: swing(weapon, ++strikeCount, combo), interval}
    },
    recover() {
      const now = performance.now()
      if (now - foe.recovered >= 460) foe.recovered = now
    },
    enemyStrike(interval, move) {
      contact(foe, performance.now(), interval, move)
    },
    update(next) {
      if (next.encounterId !== state.encounterId) {
        const now = performance.now()
        foe = newEncounter(next.boss, now)
        // A fresh retry or travel can interrupt an earlier transition.
        if (departing && departing.state.encounterId !== state.encounterId) departing = null
        spawnTime = next.boss && !departing ? now : -Infinity
      }
      state = { ...state, ...next }
    },
    hit(side, amount, kind = 'normal') {
      const start = performance.now()
      if (side === 'enemy') foe.hurt = {start,kind}
      if (kind === 'spirit') {
        const volley = events.findLast(e => e.kind === kind && start - e.start < 64)
        if (volley) {
          volley.amount += amount
          volley.label = '−' + volley.amount
          return
        }
      }
      const n = events.filter((e) => e.side === side && start - e.start < 445).length
      const label = typeof amount === 'number' ? '−' + Math.round(Math.abs(amount)) : String(amount)
      if (events.length >= 12) events.shift()
      events.push({
        start,
        side,
        label,
        amount,
        kind,
        heavy: side === 'hero' && state.boss,
        dx: n === 0 ? 0 : n % 2 ? 150 : -150,
      })
    },
    depart(retreat = false) {
      departing = { state, foe, retreat, start: performance.now() }
    },
    forge: workshop.start,
    win() {
      lastVictory = performance.now()
    },
    destroy() {
      stopped = true
      cancelAnimationFrame(raf)
    },
  }
}
