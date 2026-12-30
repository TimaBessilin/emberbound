// Kestrel. All paths are in scene pixels and all ages are relative to the
// selected move, so reverse scrubbing never leaves a particle behind.
const palette = {
  k: '#100f20',
  u: '#102942',
  v: '#095068',
  j: '#087884',
  n: '#0aa59f',
  c: '#38d9c3',
  e: '#95ffe1',
  Q: '#e4fff9',
  Y: '#fff8ac',
  W: '#fffde5',
  y: '#ffda71',
  g: '#f4983b',
  o: '#b95e32',
  p: '#521632',
  r: '#a01b39',
  R: '#ef3541',
  H: '#ff8668',
  d: '#46425f',
  m: '#767998',
  s: '#adbcd7',
  i: '#dbedee',
}
const sea = 'uvncQ'
const ruby = 'prRHW'
const gold = 'pogyW'
const ease = (a) => 1 - (1 - a) ** 3
const clamp = (a) => Math.min(1, Math.max(0, a))
const fade = (t, start, rise, fall, end) =>
  Math.min(clamp((t - start) / rise), clamp((end - t) / (end - fall)))
const bez = (a, b, c, t) => (1 - t) ** 2 * a + 2 * (1 - t) * t * b + t * t * c
const tau = 2 * Math.PI
const { sin, cos, round, abs } = Math

function pen(c) {
  let color
  function dot(x, y, ink, w = 1, h = w) {
    if (color !== ink) {
      c.fillStyle = palette[ink]
      color = ink
    }
    c.fillRect(round(x), round(y), w, h)
  }
  function stamp(x, y, rows, flip = false) {
    for (let j = 0; j < rows.length; j++) {
      const row = rows[j]
      for (let i = 0; i < row.length; i++) if (row[i] !== '.') dot(x + (flip ? -i : i), y + j, row[i])
    }
  }
  // A narrow, curved brush with a dark underside and a sharp luminous bevel.
  function sweep(path, a, b, width, inks = sea) {
    if (a >= b || width <= 0) return
    const [x, y, u, v, endX, endY] = path
    const n = Math.ceil(2 * Math.max(1, abs(x - u), abs(y - v), abs(u - endX), abs(v - endY)))
    for (let l = 0; l < inks.length; l++) {
      const alpha = l / (inks.length - 1)
      for (let i = Math.ceil(n * a); i <= n * b; i++) {
        const t = i / n
        const k = (t - a) / (b - a)
        const thick = width * Math.sqrt(k * (1 - k)) * 2
        const size = round(thick * (1 - alpha * 0.78))
        if (!size) continue
        const corner = Math.floor(size / 2)
        dot(
          bez(x, u, endX, t) - corner,
          bez(y, v, endY, t) - corner + round((0.5 - alpha) * thick * 0.36),
          inks[l],
          size
        )
      }
    }
  }
  function flash(x, y, r, inks = gold) {
    if (r < 1) return
    // Bevel four tapered points, leaving a small hot core.
    for (let h = -round(r); h <= round(r); h++) {
      const w = round(0.71 * r * (1 - Math.min(1, abs(h) / r) ** 0.46) ** 2)
      dot(x - w, y + h, inks[2], 2 * w + 1, 1)
      if (abs(h) < r * 0.8) {
        const inner = round(w * 0.64)
        dot(x - inner, y + h, inks[3], inner * 2 + 1, 1)
      }
      if (abs(h) < r * 0.53) {
        const core = round(w * 0.39)
        dot(x - core, y + h, inks[4], core * 2 + 1, 1)
      }
    }
  }
  function spill(x, y, age, inks = gold, dist = 27) {
    if (age < 0 || age > 460) return
    const t = age / 460
    for (let i = 0; i < 13; i++) {
      const a = (tau * i) / 13 + 0.2
      const r = dist * (0.35 + ((i * 7) % 9) * 0.08)
      const f = (p) => [x + cos(a) * r * ease(p), y + sin(a) * r * ease(p) - 8 * p + 16 * p * p]
      const tail = f(Math.max(0, t - 0.14))
      const tip = f(t)
      sweep([...tail, ...tail, ...tip], 0, 1, (1 - t) * 3, inks)
      if (t < 0.88) dot(...tip, inks[t < 0.4 ? 4 : 2])
    }
  }
  return { dot, stamp, sweep, flash, spill }
}

const knife = [
  '..........k',
  '.........kQk',
  '........kQek',
  '.......kQeck',
  '..kk..kQecnk',
  '..kykkQecnk',
  '...kyyecnk',
  '...kogyk',
  '..kokkyyk',
  '.kgk..kkk',
  'kyk',
  'kk',
]
const heart = [
  '..kkkk...kkkk..',
  '.kHHHRk.kRRRrk.',
  'kHWWYHRkRRRRrrk',
  'kHYHRRRRRRRrrrk',
  'kHRRRRRRRRrrrrk',
  'kRRRRRRRRrrrppk',
  '.kRRRRRrrrrppk.',
  '..kRRRrrrrppk..',
  '...kRRrrrppk...',
  '....kRrrppk....',
  '.....krppk.....',
  '......kpk......',
  '.......k.......',
]
const skull = [
  '...rrrrr...',
  '.rrHHHHHrr.',
  '.rHYYYYYHr.',
  'rHYWWWWWWYr',
  'rYYWWWWYYYr',
  'rYkkkYkkkHr',
  'rHkkkYkkkHr',
  '.rHYYkYYHr.',
  '..rrHHHrr..',
  '...rYrHr...',
  '...r.r.r...',
]

// One blade spent per Shadowstrike. Higher ranks carry up to four.
function shadow(p, { back, t, hx, hy, ex, ey, charges, hit, remaining }) {
  if (back)
    for (let i = 0; i < charges; i++) {
      const x = hx + (i - (charges - 1) / 2) * 13,
        y = hy - 56 + sin(t / 120 + i) * 2
      p.stamp(x + (i % 2 ? 6 : -6), y - 6, knife, i % 2)
    }
  if (hit > 540) return
  const sign = remaining % 2 ? 1 : -1
  const age = hit
  if (back) {
    const dash = fade(age, -260, 200, 120, 390)
    if (!dash) return
    for (let j = 0; j < 7; j++) {
      const y = hy - 4 - j * 5
      p.sweep(
        [hx - 68, y + sign * (j - 3) * 2, hx - 34, y + 2, hx + 4, y],
        (1 - dash) * 0.85,
        1,
        2 + (j % 3),
        j % 2 ? 'uvjc' : 'kuvj'
      )
    }
  } else {
    const a = ease(clamp((age - 50) / 480))
    const b = ease(clamp((age + 95) / 265))
    const y = ey - 22
    p.sweep([ex - 56, y - sign * 14, ex + 3, y, ex + 46, y + sign * 13], a, b, 8, 'kuvjcQ')
    p.sweep([ex - 48, y - sign * 19, ex + 6, y - sign * 5, ex + 36, y + sign * 5], a, b, 2, 'jnce')
    p.flash(ex - 3, y, 12 * fade(age, -40, 60, 50, 210), sea)
    p.spill(ex - 3, y, age, sea)
  }
}

// Flurry: three parallel talon cuts stay scored into the air for a beat.
function frenzy(p, { back, t, hx, hy, ex, ey, cuts }) {
  if (back) {
    const rise = fade(t, 300, 350, 1810, 2440)
    for (let i = 0; i < 6; i++) {
      const u = (t / 360 + i * 0.39) % 1
      const y = hy - 3 - (i % 3) * 9
      p.sweep(
        [hx - 7, y, hx - 27, y - 4, hx - 53, y - 12],
        u * 0.65,
        u * 0.65 + 0.32,
        4 * rise * sin(Math.PI * u),
        i % 2 ? sea : gold
      )
    }
    return
  }
  for (let i = 0; i < 3; i++) {
    const age = cuts[i]
    if (age === undefined || age > 480) continue
    const x = ex - 15 + 14 * i,
      y = ey - 23 + (i - 1) * 4
    const line = [x + 21, y - 24, x - 4, y - 10, x - 16, y + 22]
    p.sweep(
      line,
      clamp((age - 160) / 320),
      ease(clamp((age + 130) / 310)),
      2 + 4 * fade(age, -100, 65, 90, 380),
      sea
    )
    p.flash(x + 1, y - 3, 10 * fade(age, -50, 60, 50, 230))
    p.spill(x + 1, y - 3, age, sea, 19)
  }
}

function mark(p, { back, t, hx, hy, ex, ey, hit, charges, remaining }) {
  const z = fade(t, 300, 270, 1700, 2190)
  if (!z) return
  const y = ey - 62 - (1 - z) * 12 + sin(t / 124) * 2
  const shock = fade(hit, -30, 50, 50, 215)
  if (back) {
    for (const s of [-1, 1]) {
      const x = ex + s * (33 - 10 * z + shock * 5)
      p.sweep([ex, ey + 3, x, ey + 2, x, ey - 20], 0, z, 4, ruby)
      p.sweep([x, ey - 18, x, ey - 41, ex + s * 13, y], 1 - z, 1, 3, 'prRH')
    }
    return
  }
  if (charges || hit < 90) p.stamp(ex - 7, y - 6 - 3 * shock, heart)
  for (const s of [-1, 1]) {
    const x = ex + s * (15 - 4 * z + shock * 4)
    p.dot(x, y - 2, 'r', 2, 5)
    p.dot(x - s, y - 1, 'H', 2, 3)
    p.dot(x - s * 2, y, 'W', 2, 1)
  }
  if (hit < 240) {
    const sign = remaining % 2 ? 1 : -1
    p.sweep([ex - 14, y - sign * 14, ex, y, ex + 11, y + sign * 9], clamp(hit / 240), 1, 3, sea)
    p.flash(ex + 9, y + sign * 8, 3)
  }
  p.flash(ex, y, 9 * shock, ruby)
  if (!charges) p.spill(ex, y, hit, ruby, 23)
  p.flash(ex - 3, ey - 23, 11 * shock, ruby)
  p.spill(ex - 3, ey - 23, hit, ruby, 22)
}

// A silk-lined crescent cups the wearer. A blade impact flexes the edge
// inwards, then sends two ripples away from the point of contact.
function barrier(p, { back, t, hx, hy, hit: age }) {
  const z = fade(t, 310, 340, 2020, 2530)
  if (!z) return
  const recoil = fade(age, -30, 65, 60, 270)
  const y = hy - 24
  const x = hx + 31 - 5 * recoil
  if (back) {
    for (const s of [-1, 1]) {
      p.sweep([hx - 26, hy, hx, hy + s * 9, hx + 26, hy], 0, z, 4, 'uvjc')
      p.sweep([hx - 29, hy - 8, hx - 45, y - 26, hx, y - 30], 0, z, 2, 'uvnc')
    }
    return
  }
  const a = (1 - z) * 0.5
  p.sweep([hx + 3, y - 33, x + 24, y - 9, x, y], a * 2, 1, 9, 'kuvjn')
  p.sweep([hx + 3, y + 30, x + 25, y + 13, x, y], a * 2, 1, 9, 'kuvjn')
  const path = [hx + 4, y - 34, hx + 68 - 10 * recoil, y, hx + 4, y + 32]
  p.sweep(path, a, 1 - a, 5, sea)
  for (let i = 0; i < 4; i++) {
    const pos = (t / 1700 + i * 0.25) % 1
    if (pos <= a || pos >= 1 - a) continue
    const u = bez(path[0], path[2], path[4], pos)
    p.flash(u, y - 33 + 66 * pos, 3)
  }
  if (age < 0 || age > 420) return
  const wave = age / 420
  p.sweep(path, Math.max(0, 0.36 - wave * 0.4), 0.5 - wave * 0.49, 4, gold)
  p.sweep(path, 0.5 + wave * 0.49, Math.min(1, 0.64 + wave * 0.4), 4, gold)
  p.flash(x + 4, y, 15 * (1 - wave) ** 2)
  p.spill(x + 4, y, age)
}

// A tiny skull burns down into a single charge and circles back to Kestrel.
function harvest(p, { back, t, hx, hy, ex, ey }) {
  if (back) {
    const z = fade(t, 300, 350, 850, 1270)
    if (!z) return
    for (const s of [-1, 1]) {
      p.sweep([ex + s * 25, ey - 5, ex + s * 18, ey + 5, ex, ey - 4], 0, z, 6, ruby)
      for (let i = 0; i < 4; i++) {
        const x = ex + s * (6 + i * 5)
        p.sweep(
          [x, ey, x + 3 * s, ey - 13, x + 5 * sin(t / 80 + i), ey - 23 + 8 * cos(t / 80 + i)],
          0,
          z,
          6 - i,
          ruby
        )
      }
    }
    return
  }
  if (t < 680) return
  const age = t - 800
  p.sweep(
    [ex - 47, ey - 1, ex + 28, ey - 5, ex + 7, ey - 50],
    clamp(age / 530),
    ease(clamp((age + 120) / 330)),
    7,
    ruby
  )
  p.flash(ex, ey - 23, 13 * fade(age, -40, 60, 20, 280), ruby)
  p.spill(ex, ey - 23, age, ruby)
  if (age < 20) return
  const u = clamp((age - 330) / 570)
  const sx = ex,
    sy = ey - 24 - 21 * ease(clamp(age / 330))
  const x = bez(sx, ex - 36, hx, u)
  const y = bez(sy, 2, hy - 54, u)
  p.sweep([sx, sy, ex - 36, 2, hx, hy - 54], clamp((age - 520) / 590), u, 7, sea)
  if (u < 0.48) {
    for (let i = -1; i <= 1; i++)
      p.sweep(
        [x + i * 4, y, x + i * 6, y - 6, x + i * 5 + 2 * cos(t / 65 + i), y - 12 - 4 * sin(t / 110 + i)],
        0,
        1,
        6,
        ruby
      )
    p.stamp(x - 5, y - 5, skull)
  }
  if (u > 0.41 && t < 2390) p.stamp(x - 6, y - 6 + clamp((t - 2050) / 340) * 29, knife)
  p.flash(x, y, 8 * (1 - clamp(abs(u - 0.46) * 7)), sea)
  p.flash(x, y, 10 * fade(t, 1630, 70, 1710, 1910), sea)
  p.spill(hx, hy - 54, t - 1700, sea, 16)
  p.spill(hx, hy - 24, t - 2340, sea, 14)
}

// A spectral hand closes in from above. Its index touches first, then the
// curved knuckles fold and lift away, leaving a crimson star at the wound.
function reaper(p, { back, t, ex, ey }) {
  const z = fade(t, 320, 360, 1300, 2100)
  if (!z) return
  const grasp = ease(fade(t, 610, 190, 900, 1540))
  const x = ex - 4,
    y = ey - 21
  const wrist = x - 39 + 7 * grasp,
    top = y - 46 - 5 * (1 - z) + 13 * grasp
  if (back) {
    p.sweep([wrist - 28, top - 12, wrist - 17, top - 6, wrist, top], 1 - z, 1, 12, sea)
    p.sweep([wrist - 4, top + 6, wrist, top, wrist + 4, top - 6], 0, z, 6, gold)
  }
  if (!back) {
    for (let finger = 3; finger >= 0; finger--) {
      const joint = wrist + 11 - finger * 3,
        j = top - 4 + finger * 5
      const bend = joint + 11 - finger,
        k = j + 2 + grasp * 10
      const tip = bend + 10 - grasp * 9,
        end = k + 9 + grasp * 7
      const bone = (ax, ay, bx, by, w) => {
        p.sweep([ax, ay, (ax + bx) / 2, (ay + by) / 2, bx, by], 0, 1, w * z, 'kdmsW')
      }
      bone(wrist, top, joint, j, 7)
      bone(joint, j, bend, k, 6)
      bone(bend, k, tip, end, 5)
      if (!finger) bone(tip, end, tip + 7 + (x - tip - 7) * grasp, end + 3 + (y - end - 3) * grasp, 4)
    }
    const age = t - 800
    const flash = fade(age, -60, 70, 60, 300)
    for (const s of [-1, 1]) {
      p.sweep([x, y, x + s * 10, y - 9, x + s * 22, y - 21], 0, flash, 5, ruby)
      p.sweep([x, y, x + s * 10, y + 9, x + s * 19, y + 18], 0, flash, 5, ruby)
    }
    p.flash(x, y, 24 * flash, ruby)
    p.spill(x, y, age, ruby, 33)
    if (age >= 0)
      p.sweep(
        [x - 4, y + 27, x + 3, y - 12, x + 8, y - 40],
        clamp(age / 1000),
        ease(clamp(age / 240)),
        4,
        ruby
      )
  }
}

// The fifth step releases a sidestep, followed by a gilded counter cut.
function footwork(p, { back, t, hx, hy, ex, ey, dodge: evade, hit: age }) {
  if (back) {
    for (let i = 0; i < 5; i++) {
      const age = evade + 125 - 30 * i
      if (age < 0 || age > 810) continue
      const x = 41 + 6 * i,
        y = 88 + (i % 2 ? 3 : -1)
      const ink = age < 140 ? 'W' : age < 410 ? 'y' : age < 610 ? 'g' : 'o'
      p.dot(x, y, ink, 2, 2)
      p.dot(x + 3, y - 1, ink, 3, 2)
    }
    const z = fade(evade, -160, 160, 140, 580)
    for (let i = 0; i < 4; i++) {
      const y = hy - 4 - 7 * i
      p.sweep([hx + 3, y, 83, y - 6, 97, y - 18], 1 - z, 1, 3, i % 2 ? gold : sea)
    }
    return
  }
  if (evade >= 0 && evade < 520) {
    for (let i = 0; i < 3; i++) {
      const u = clamp(evade / 490 + i * 0.14)
      p.sweep([80, hy - 3, 66, hy - 29, 89, hy - 47], u, Math.min(1, u + 0.3), 4, gold)
    }
  }
  if (age > 700) return
  const y = ey - 20
  p.sweep(
    [hx - 22, hy + 1, ex - 11, y + 12, ex + 23, y - 21],
    clamp(age / 600),
    ease(clamp((age + 150) / 310)),
    7,
    gold
  )
  p.sweep(
    [hx - 22, hy + 3, ex - 12, y + 19, ex + 24, y - 13],
    clamp((age - 70) / 600),
    ease(clamp((age + 80) / 310)),
    4,
    sea
  )
  p.flash(ex, y, 14 * fade(age, -40, 60, 0, 245))
  p.spill(ex, y, age, gold, 27)
}

const moves = {
  rogue_base: shadow,
  rogue_s2l: frenzy,
  rogue_s2r: mark,
  rogue_s3l: barrier,
  rogue_s3c: harvest,
  rogue_s3r: reaper,
  rogue_passive: footwork,
}
export function rogueFX(c, f) {
  const original = c.fillStyle
  moves[f.id](pen(c), f)
  c.fillStyle = original
}
