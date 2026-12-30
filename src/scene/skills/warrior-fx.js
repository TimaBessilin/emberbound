// Bastion's magic is hammered metal. Sun lozenges, gilding and a chipped blue
// edge recur on his armour, guard, ram, standard and counterattack.
const ink = {
  k: '#100f20',
  d: '#2a314c',
  m: '#455b83',
  s: '#698bb5',
  c: '#9dcce3',
  i: '#d6f3fe',
  n: '#1568a2',
  C: '#55ccff',
  I: '#a1f5ff',
  W: '#fffdea',
  b: '#6d3038',
  t: '#ac5332',
  o: '#de8230',
  g: '#ffb23c',
  y: '#ffe27c',
  Y: '#fff7b5',
  q: '#571334',
  r: '#a01a33',
  R: '#e52e38',
  H: '#ff7757',
  F: '#ff5618',
  a: '#166468',
  e: '#42e6ab',
  E: '#b4ffd3',
}
// Grounded effects are fixed to the original stance when the actor steps or recoils.
const stance = 64
const { round, abs, sin, cos, PI } = Math
const unit = (x) => Math.max(0, Math.min(1, x))
const phase = (t, start, end) => unit((t - start) / (end - start))
const out = (x) => x * (2 - x)
const gate = (t, a, b, c, d) => out(phase(t, a, b)) * out(phase(t, d, c))

function brush(c) {
  const box = (x, y, w, h, color) => {
    x = round(x)
    y = round(y)
    const l = Math.max(0, x),
      r = Math.min(224, x + round(w))
    const top = Math.max(0, y),
      bottom = Math.min(112, y + round(h))
    if (r <= l || bottom <= top) return
    c.fillStyle = ink[color]
    c.fillRect(l, top, r - l, bottom - top)
  }
  const dot = (x, y, col) => box(x, y, 1, 1, col)
  const line = (x, y, X, Y, col) => {
    const n = Math.max(1, Math.ceil(abs(X - x)), Math.ceil(abs(Y - y)))
    for (let i = 0; i <= n; i++) dot(x + ((X - x) * i) / n, y + ((Y - y) * i) / n, col)
  }
  const star = (x, y, r, col) => {
    r = round(r)
    if (!r) return
    box(x - r, y, r * 2 + 1, 1, col)
    box(x, y - r, 1, r * 2 + 1, col)
    if (r > 2) box(x - 1, y - 1, 3, 3, col)
    dot(x, y, 'W')
  }
  const diamond = (x, y, w, h, col) => {
    if (h <= 0) return
    for (let j = -h; j <= h; j++) {
      const n = round(w * (1 - abs(j / h)))
      box(x - n, y + j, 2 * n + 1, 1, col)
    }
  }
  // An impact throws long chips, then gravitating embers. Seekable and seeded by index.
  const impact = (x, y, age, scale, hot = 'g', cold = 'Y') => {
    if (age < 0 || age >= 560) return
    const u = age / 560
    for (let i = 0; i < 15; i++) {
      const life = 0.56 + (i % 5) * 0.11
      if (u >= life) continue
      const a = i * 2.4 + 0.4,
        len = (13 + ((i * 11) % 27)) * scale
      const v = u / life,
        d = out(v) * len + 3
      const px = x + cos(a) * d,
        py = y + sin(a) * d * 0.75 - u * 22 + u * u * 42
      const tail = (1 - v) ** 2 * len * 0.38
      line(px, py, px - tail * cos(a), py - tail * sin(a), hot)
      if (v < 0.55) line(px, py, px - tail * cos(a) * 0.56, py - tail * sin(a) * 0.56, cold)
      if (v < 0.32) box(px, py, 2, 2, 'W')
    }
    if (age < 180) {
      const r = round((1 - age / 180) * 14 * scale)
      diamond(x, y, r, 3, hot)
      diamond(x, y, 3, r, hot)
      star(x, y, r, cold)
    }
  }
  return { box, dot, line, star, diamond, impact }
}

// A convex kite with a steel spine. Each row unfolds from the centerline.
function shield(p, x, y, open, shine) {
  const { box, dot, diamond } = p
  for (let j = -round(19 * out(open)); j <= round(20 * out(open)); j++) {
    const w = round(open * (j < -14 ? 2 * (j + 19) : j <= 5 ? 10 : 10 - ((j - 5) * 2) / 3))
    const edge = abs(j + 4) > 14
    box(x - w - 1, y + j, 2 * w + 3, 1, 'k')
    box(x - w, y + j, w * 2 + 1, 1, j < -12 ? 'Y' : 'o')
    if (w < 2) continue
    box(x - w + 1, y + j, w - 1, 1, j < 1 ? 's' : 'm')
    box(x, y + j, w, 1, j < 1 ? 'm' : 'd')
    dot(x - w, y + j, 'y')
    if (w >= 4) {
      dot(x - w + 2, y + j, edge ? 'o' : 'c')
      dot(x + w - 2, y + j, edge ? 't' : 's')
      box(x - 1, y + j, 3, 1, 't')
      dot(x, y + j, 'y')
    }
    const q = shine - j
    if (q > -w && q < w) box(x + q - 1, y + j, 2, 1, 'i')
  }
  if (open > 0.62) {
    diamond(x, y - 2, 6, 9, 'k')
    diamond(x, y - 2, 5, 8, 'g')
    diamond(x, y - 2, 3, 6, 'Y')
    diamond(x, y - 2, 2, 4, 'W')
    for (const dx of [-6, 6]) for (const dy of [-10, 4]) dot(x + dx, y + dy, 'W')
  }
}

function ironShield(p, { hx: x, hy: y, t, back, hit: age }) {
  const u = gate(t, 320, 690, 2050, 2490)
  if (!u) return
  const kick = gate(age, -10, 30, 60, 260)
  const X = x + 27 - 3 * kick,
    Y = y - 23 + 1.5 * sin(t * 0.008)
  const { dot, line, star, impact } = p
  if (back) {
    // A luminous vault closes over the knight, but never masks his face.
    for (const side of [-1, 1])
      for (let j = 0; j < 88 * u; j++) {
        const a = j * 0.029 - 0.95
        const px = x + side * cos(a) * 36,
          py = y - 24 - sin(a) * 30
        dot(px, py, 'n')
        if ((j + Math.floor(t / 42)) % 25 < 17) dot(px, py + 1, 'C')
        if ((j + Math.floor(t / 42)) % 25 < 4) star(px, py, 1, 'I')
      }
    return
  }
  shield(p, X, Y, u, round(((t % 710) / 710) * 75) - 38)
  star(X, Y - 2, (3 + kick * 7) * u, 'Y')
  impact(X + 10, Y - 4, age, 0.83, 'C', 'I')
  if (age >= 0 && age < 310) {
    const v = age / 310
    const px = X + 11 + v * 31,
      py = Y - 5 - v * 37
    line(px, py, px - 12 * (1 - v), py + 14 * (1 - v), 'I')
    star(px, py, 3 * (1 - v), 'C')
  }
}

function warCry(p, { hx: x, hy: y, ex, ey, t, back, hit }) {
  const { box, star, line, impact } = p
  const charge = gate(t, 320, 608, 970, 1200)
  if (back) {
    // Brass echoes pull inward before the cry breaks outward.
    for (let i = 0; i < 5; i++) {
      const u = (t - 310 - i * 32) / 432
      if (u <= 0 || u >= 1) continue
      const a = (i - 2) * 0.76
      const r = 58 - u * 43
      const px = x - Math.cos(a) * r,
        py = y - 30 + Math.sin(a) * r * 0.62
      line(px, py, px - Math.cos(a) * 7, py + Math.sin(a) * 4, 'o')
      star(px, py, 2 * sin(PI * u), 'y')
    }

    for (let i = 0; i < 14; i++) {
      const u = ((t - 540 - i * 41) % 360) / 360
      if (u < 0 || t > 2180) continue
      const w = sin(PI * u) * gate(t, 600, 810, 1740, 2180)
      const px = x - 5 - u * 38
      box(px, y - 4 - i * 2, 24 * w, i % 3 ? 1 : 2, i % 3 ? 'o' : 'y')
    }
    return
  }
  star(x + 10, y - 33, charge * 3, 'Y')
  // Three fronts propagate from the lifted visor, each crest splitting at its tips.
  for (let i = 0; i < 3; i++) {
    const u = (t - 540 - i * 132) / 515
    if (u < 0 || u >= 1) continue
    const X = stance + 10 + u * 58,
      Y = y - 33
    const h = 4 + round(24 * out(u)),
      fade = unit((1 - u) * 3)
    for (let j = -h; j <= h; j++) {
      const q = j / h,
        w = round((1 - q * q) * 6 * fade)
      const px = X - q * q * h * 0.53
      if (w === 0) continue
      box(px - w, Y + j, w + 1, 1, 't')
      box(px - w + 1, Y + j, w, 1, 'g')
      box(px - w * 0.55, Y + j, Math.ceil(w * 0.55), 1, 'Y')
      if (abs(q) < 0.38) box(px, Y + j, 1, 1, 'W')
    }
    star(X, Y, 3 * fade, 'W')
  }
  if (hit < 200) {
    const age = hit
    impact(ex - 14, ey - 19, age, 0.68)
    if (age > 170) return
    for (let i = 0; i < 3; i++) {
      const u = phase(age, -170 + 35 * i, 95 + 35 * i)
      const px = 53 + u * 85,
        py = y - 24 + i * 5
      if (u > 0 && u < 1) line(px, py, px - 26 * sin(PI * u), py + 4 * sin(PI * u), i === 1 ? 'W' : 'y')
    }
  }
}

function bash(p, { hx: x, hy: y, ex, ey, hit: age, back }) {
  const { box, dot, diamond, impact } = p
  const u = gate(age, -460, -145, 80, 345)
  if (!u) return
  const thrust = gate(age, -165, -5, 70, 320)
  const X = Math.min(x + 15 + 22 * thrust, ex - 8),
    Y = y - 20
  if (back) {
    for (let i = 0; i < 8; i++)
      box(X - 36 - (i % 3) * 9, Y - 13 + i * 4, 37 * thrust, i % 3 === 0 ? 2 : 1, i % 3 === 1 ? 'g' : 'c')
    box(x + 2, Y - 3, X - x, 7 * u, 'd')
    box(x + 2, Y - 2, X - x, 2 * u, 'c')
    box(x + 2, Y + 1, X - x, 1 * u, 'g')
    return
  }
  // Thick steel ram and brass conical boss. One impact per charge spent.
  for (let j = -round(16 * u); j <= round(16 * u); j++) {
    const w = round(Math.sqrt(1 - (j / 16) ** 2) * u * 7)
    box(X - w - 4, Y + j, w * 2 + 6, 1, 'k')
    box(X - w - 3, Y + j, 4, 1, j < 0 ? 's' : 'm')
    box(X - w - 1, Y + j, 2 * w + 2, 1, 'g')
    if (w > 1) box(X - w, Y + j, 2 * w, 1, j < -6 ? 'c' : j > 7 ? 'm' : 's')
    if (w > 3) box(X - w + 2, Y + j, 2 * w - 3, 1, j < 2 ? 'm' : 'd')
    dot(X + w, Y + j, 'Y')
    if (j % 6 === 0) dot(X - w - 2, Y + j, 'i')
  }
  if (u > 0.6) {
    diamond(X + 3, Y, 8, 10, 'k')
    diamond(X + 3, Y, 7, 9, 'o')
    diamond(X + 3, Y - 2, 6, 6, 'y')
    diamond(X + 5, Y - 2, 3, 4, 'W')
  }
  impact(ex - 9, ey - 20, age, 1.13)
}

function berserker(p, { hx: x, hy: y, ex, ey, t, back, hit: age }) {
  const { box, line, dot, star, impact } = p
  const u = gate(t, 340, 785, 2020, 2510)
  if (!u) return
  if (back) {
    // Flame tips curl back, following the hot iron through its overhead arc.
    for (let i = 0; i < 19; i++) {
      const q = i / 9 - 1,
        px = x + q * 29
      const h =
        u * (25 + 19 * sin((PI * i) / 18) + 12 * sin(t * 0.014 + i * 1.39) + 6 * cos(t * 0.006 + i * 2.5))
      for (let j = 0; j < h; j++) {
        const v = j / h
        const X = px - v * 6 + v * 5 * sin(v * 6 + t * 0.012 + i)
        const w = 5 - round(v * 5)
        box(X - w, y - j, w * 2 + 1, 1, v > 0.77 ? 'R' : 'r')
        box(X - w * 0.6, y - j, w + 1, 1, v > 0.4 ? 'F' : 'g')
      }
      const lift = (t / 530 + i * 0.348) % 1
      dot(px - lift * 5, y - u * (25 + 48 * lift), i % 3 ? 'g' : 'H')
    }
    return
  }
  // White-hot cutting edge and the two darker wakes that trail the maul.
  if (age > -230 && age < 245) {
    const peak = phase(age, -195, 5)
    const tail = phase(age, -80, 230)
    for (let i = round(100 * tail); i < round(100 * peak); i++) {
      const a = -2.6 + i * 0.0255,
        w = sin((PI * i) / 100)
      for (let r = 0; r < 6 + 6 * w; r++) {
        const R = 46 - r
        dot(x + 3 + cos(a) * R, y - 9 + sin(a) * R * 0.95, r < 2 ? 'Y' : r < 5 ? 'g' : r < 7 ? 'F' : 'R')
      }
    }
  }
  if (age >= 0 && age < 710) {
    const front = out(age / 710)
    for (let i = 0; i < 4; i++) {
      const px = ex - 20 + front * (i % 2 ? -1 : 1) * (14 + i * 6)
      const py = ey + (i % 3) * 2
      line(px, py, px + 8 * (1 - front), py - 13 * (1 - front), i % 2 ? 'F' : 'y')
      star(px, py, 4 * (1 - front), 'g')
    }
  }
  impact(ex - 15, ey - 7, age, 1.22, 'F', 'y')
}

const crest = [
  '.ggg...ggg.',
  'gYYYg.gYYyg',
  'gYWWYgYyYyg',
  'gyWYyyyyyog',
  'ogyYYYYyogo',
  '.ogyyyyoog.',
  '..ogyyoog..',
  '...oggoo...',
  '....ogo....',
  '.....o.....',
]
function rally(p, { hx: x, hy: y, t, back, healed }) {
  const { box, line, star, dot, diamond } = p
  const u = gate(t, 300, 790, 1950, 2470)
  if (!u) return
  if (back) {
    const X = stance - 23,
      Y = y - 66 * u
    box(X - 2, Y, 5, y - Y, 'k')
    box(X - 1, Y, 3, y - Y, 't')
    box(X - 1, Y, 1, y - Y, 'y')
    diamond(X, Y, 4, 7, 'k')
    diamond(X, Y, 3, 6, 'g')
    diamond(X, Y - 1, 1, 4, 'Y')
    for (let i = 1; i < 30; i++) {
      const wave = sin(t * 0.012 - i * 0.24)
      const py = Y + 5 + round(wave * i * 0.09)
      const h = 20
      for (let j = 0; j < h; j++) {
        if (i > 29 - Math.min(j, h - 1 - j) * 0.65 || py + j > y) continue
        const border = j === 0 || j === h - 1 || i > 28 - Math.min(j, h - 1 - j) * 0.65
        let col = border ? 'g' : wave < -0.5 ? 'r' : wave > 0.8 ? 'H' : 'R'
        if (i >= 7 && i <= 17 && j >= 5 && j < 15) col = crest[j - 5][17 - i].replace('.', col)
        dot(X - i - 1, py + j, col)
      }
    }
    star(X, Y - 3, 4 * u, 'Y')
  }
  if (!healed) return
  for (let i = 0; i < 9; i++) {
    const v = ((t - 440 - i * 121) % 910) / 910
    if (v < 0 || back !== (i % 2 === 0)) continue
    const a = i * 2.4 + v * 1.5
    const X = x + cos(a) * (28 - v * 8),
      Y = y - v * 51
    const r = round(u * 4 * sin(PI * v))
    if (!r || (abs(X - x) < 13 && v > 0.46)) continue
    line(X, Y + 4, X, Y + 10, 'a')
    box(X - r, Y - 1, r * 2 + 1, 3, 'e')
    box(X - 1, Y - r, 3, r * 2 + 1, 'e')
    star(X, Y, r - 1, 'E')
  }
  for (let i = 0; i < 112; i++) {
    const a = (PI * i) / 112 + (back ? PI : 0)
    const X = x + cos(a) * u * 32,
      Y = y - 3 + sin(a) * u * 7
    dot(X, Y, 'e')
    if ((i + Math.floor(t / 32)) % 17 < 8) dot(X, Y - 1, 'E')
  }
}

function wall(p, { hx: x, hy: y, t, back }) {
  const { box, dot, diamond, impact, line } = p
  const age = t - 800
  if (back) {
    for (let i = 0; i < 17; i++) {
      const u = (age + 380 - i * 10) / 720
      if (u < 0 || u >= 1) continue
      box(x + 24 + cos(i) * 22 * u, y - 36 * u * (1 - u), 4 * (1 - u), 3 * (1 - u), i % 2 ? 's' : 'm')
    }
  }
  // The hero can lunge past the parapet on a simultaneous counter.
  if (back !== (x > stance + 4)) return
  // The keep rises course by course. A hit breaks the keystone and the
  // unlocked blocks tumble outwards rather than vanishing in a flash.
  for (let row = 0; row < 6; row++)
    for (let col = 0; col < 3; col++) {
      const i = row * 3 + col,
        side = col === 1 ? (row % 2 ? 1 : -1) : col - 1
      const lift = out(phase(t, 320 + row * 40, 535 + row * 40))
      const fall = phase(age, 180 + ((i * 41) % 240), 850 + ((i * 17) % 370))
      const w = 8
      const X = stance + 9 + col * 8 + side * fall * (9 + ((i * 7) % 26))
      const Y = y + 1 - round(lift * (row * 8 + 8)) - fall * (12 + ((i * 13) % 25)) + fall * fall * 99
      if (Y >= y + 1 || (row === 5 && col === 1)) continue
      const h = Math.min(8, y + 1 - Y)
      const brick = (dx, dy, dw, dh, ink) => box(X + dx, Y + dy, dw, Math.min(dh, h - dy), ink)
      brick(0, 0, w + 1, 8, 'k')
      brick(1, 1, w - 1, 6, col === 0 ? 'm' : 's')
      brick(1, 1, w - 1, 1, row > 3 || row === 0 ? 'g' : 'i')
      brick(1, 2, 1, 4, 'c')
      brick(2, 5, w - 2, 2, 'm')
      if (row === 5 || row === 0) brick(1, 2, w - 1, 1, 't')
      if (row === 4) brick(1, 6, w - 1, 1, 't')
      if (col === 2) brick(w - 1, 1, 1, 6, 'g')
      if (col === 0) brick(1, 1, 1, 6, 'o')
      if (h > 5) {
        dot(X + 3, Y + 3, 'i')
        dot(X + 3, Y + 4, 'd')
        if (row === 3 || row === 1) brick(4, 2, 2, 5, 'k')
      }
    }
  if (t >= 640 && age < 320) {
    const X = stance + 21,
      Y = y - 20
    diamond(X, Y, 6, 10, 'k')
    diamond(X, Y, 5, 9, 'o')
    diamond(X, Y, 3, 7, 'Y')
    if (age >= 0) {
      line(X - 5, Y - 13, X + 1, Y - 1, 'k')
      line(X + 1, Y - 1, X - 3, Y + 2, 'k')
      line(X - 3, Y + 2, X + 2, Y + 12, 'k')
    }
  }
  impact(stance + 33, y - 19, age, 1.03, 's', 'I')
}

function riposte(p, { ex, ey, hx: x, hy: y, back, hit: age, rage }) {
  const { star, line, diamond, box, impact } = p
  if (back) {
    for (let i = 0; i < rage; i++) {
      const X = x - 24 + i * 8,
        Y = y - 49 + i * 2
      diamond(X, Y, 4, 5, 'k')
      diamond(X, Y, 3, 4, 'R')
      diamond(X, Y, 2, 3, 'g')
      star(X, Y, 1, 'Y')
    }
    return
  }
  if (age > 520) return
  for (let i = 0; i < 3; i++) {
    const u = (age + 70 - i * 26) / 465
    if (u < 0 || u >= 1) continue
    const X = ex - 13,
      Y = ey - 21 + i * 3
    const head = out(phase(u, 0, 0.51)),
      tail = out(phase(u, 0.2, 1))
    for (let j = round(62 * tail); j < 62 * head; j++) {
      const v = j / 62
      const w = round(sin(PI * v) * (i === 1 ? 5 : 3))
      const py = Y + (v - 0.45) * (i === 0 ? -48 : i === 1 ? 6 : 43)
      const px = X - 28 + j
      box(px, py - w, 1, w * 2 + 1, 'r')
      box(px, py - w * 0.5, 1, w + 1, 'g')
      line(px, py, px + 1, py, 'W')
    }
  }
  impact(ex - 12, ey - 17, age, 0.94, 'R', 'Y')
}

const motions = {
  warrior_base: ironShield,
  warrior_s2l: warCry,
  warrior_s2r: bash,
  warrior_s3l: berserker,
  warrior_s3c: rally,
  warrior_s3r: wall,
  warrior_passive: riposte,
}
export function warriorFX(c, f) {
  const previous = c.fillStyle
  motions[f.id]?.(brush(c), f)
  c.fillStyle = previous
}
