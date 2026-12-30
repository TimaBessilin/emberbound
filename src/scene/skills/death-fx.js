// Vesper's rites. Every pose and particle is sampled directly from cast time,
// including the two planes of the summoning circles and the bone guard.
const ink = {
  k: '#100f20',
  b: '#47364b',
  s: '#796379',
  d: '#b6999a',
  w: '#e7cfab',
  W: '#fff5d6',
  v: '#34204f',
  n: '#522970',
  p: '#743993',
  u: '#a357cd',
  l: '#ce8ff2',
  L: '#f7d9ff',
  m: '#103649',
  r: '#147072',
  t: '#12bc9a',
  e: '#6dfbbc',
  f: '#e9ffd8',
  q: '#501c39',
  a: '#97203d',
  R: '#ed354d',
  H: '#ff8070',
  y: '#ffe1a2',
  z: '#234130',
  g: '#418143',
  G: '#83c732',
  h: '#c6ff45',
  Y: '#faffba',
  i: '#222753',
  j: '#2d6993',
  c: '#66dafa',
  C: '#cefaff',
}
const { round, sin, cos, PI, abs, max, min } = Math
const unit = (n) => max(0, min(1, n))
const at = (t, a, b) => unit((t - a) / (b - a))
const out = (x) => 1 - (1 - x) ** 3
const smooth = (x) => x * x * (3 - 2 * x)
const mix = (a, b, u) => a + (b - a) * u

function brush(c) {
  let floor = 112
  function dot(x, y, color, w = 1, h = 1) {
    const l = round(x),
      r = round(y)
    h = min(round(h), floor - r)
    if (round(w) <= 0 || h <= 0) return
    c.fillStyle = ink[color]
    c.fillRect(l, r, round(w), round(h))
  }
  function line(x, y, X, Y, col, w = 1) {
    const n = max(1, Math.ceil(max(abs(X - x), abs(Y - y))))
    for (let i = 0; i <= n; i++) dot(mix(x, X, i / n), mix(y, Y, i / n), col, w, w)
  }
  function stamp(x, y, rows, sub = {}) {
    rows.forEach((row, i) => {
      for (let j = 0; j < row.length; j++) if (row[j] !== '.') dot(x + j, y + i, sub[row[j]] || row[j])
    })
  }
  function star(x, y, r, pal) {
    r = round(r)
    if (r <= 0) return
    const [edge, mid, core] = pal
    dot(x - r, y, edge, 2 * r + 1)
    dot(x, y - r - 1, edge, 1, 2 * r + 3)
    if (r > 1) dot(x - 1, y - 1, mid, 3, 3)
    dot(x, y, core)
  }
  function burst(x, y, u, pal, dist = 19, n = 9) {
    if (u <= 0 || u >= 1) return
    for (let i = 0; i < n; i++) {
      const a = i * 2.4 + 0.35,
        d = dist * (0.58 + (i % 4) * 0.17),
        reach = d * out(u)
      const px = x + cos(a) * reach,
        py = y + sin(a) * reach + 9 * u * u
      line(px, py, px - 7 * cos(a) * (1 - u), py - 7 * sin(a) * (1 - u), pal[0])
      dot(px, py, pal[u < 0.45 ? 2 : 1], u < 0.55 ? 2 : 1, 1)
    }
    star(x, y, 10 * max(0, 1 - u * 2), pal)
  }
  // A segmented limb with its shadow and a thin upper highlight.
  function bone(x, y, X, Y, thick = 3) {
    line(x - 1, y - 1, X - 1, Y - 1, 'k', thick + 1)
    line(x, y, X, Y, 's', thick - 1)
    line(x, y, X, Y, 'w', thick - 2)
    dot(x, y, 'W', thick - 1, 1)
  }
  return { dot, line, stamp, star, burst, bone, clip: (y) => (floor = y) }
}

const mint = 'tef',
  violet = 'ulL',
  blood = 'RHy',
  venom = 'GhY',
  frost = 'jcC'
const heart = [
  '.kRRk.kRRk.',
  'kRyHRRRRHRk',
  'kHRRRRRRRak',
  'kRRRRRRRaak',
  '.kRRRRRaak.',
  '..kaRRaak..',
  '...kaaak...',
  '....kak....',
  '.....k.....',
]
const wraith = [
  '....tttttt...',
  '..tefffffet..',
  '.tefeeeeeeet.',
  'tefeeeeeeeet.',
  'tekkkeekkketr',
  'tekkkeekkketr',
  '.tekeeeeketr.',
  '..tertktetr..',
  '...tekkketr..',
  '....tekketr..',
  '.....teetr...',
]
const skull = [
  '...kkkkkk..',
  '..kWWwwwdk.',
  '.kWWwwwdddk',
  '.kwdwwwwsdk',
  '.kwsdkkkddk',
  '.kddketkkek',
  '..ksdkkwdkk',
  '...kkwwkwk.',
  '....kswdwk.',
  '.....kkkk..',
]
const chest = [
  '.kdwwdkk.',
  'kwdkvkwwk',
  'ksswwwdsk',
  '.kkvwvkk.',
  '..kdddsk.',
  '..kkvkk..',
  '..kdwdk..',
  '..kkkkk..',
]
const gem = ['..kkk..', '.klLlk.', 'kuLlfuk', 'kpueupk', '.kvpnk.', '..kkk..']

function halo(p, x, y, t, r, back, pal) {
  if (r < 1) return
  const h = max(2, r * 0.21)
  for (let i = 0; i <= 90; i++) {
    const a = (i * PI) / 90,
      phase = round(i + t / 30) % 30
    if (phase < 6) continue
    const X = x + cos(a) * r,
      Y = y + sin(a) * h * (back ? -1 : 1)
    p.dot(X, Y + 1, pal[0], 2, 1)
    p.dot(X, Y, phase > 24 ? pal[2] : pal[1], 2, 1)
    if (phase === 9) p.star(X, Y, 1, pal)
  }
}

function wisps(p, x, y, t, width, height, pal, amount = 10) {
  for (let i = 0; i < amount; i++) {
    const u = (t / 680 + i * 0.618) % 1,
      px = x + cos(i * 5.3) * width + sin(u * 7 + i) * 3,
      py = y - u * height
    p.dot(px, py, pal[u < 0.5 ? 1 : 0], 1, u < 0.4 ? 3 : 1)
    if (u < 0.2) p.dot(px, py, pal[2])
  }
}

// Hand, elbow and blade travel on separate arcs. The volleys are fired by
// the summons, not Vesper's weapon. Plague lights the blades before release.
function legionary(p, x, y, t, i, burning, age) {
  const wind = smooth(at(age, 0, 65))
  const slash = out(at(age, 65, 140))
  const rest = smooth(at(age, 225, 440))
  const swing = wind * (1 - rest),
    cut = slash * (1 - rest)
  const lean = round(-swing * 2 + cut * 5)
  const bob = round(sin(i * 3 + t * 0.009) * 0.8)
  const armX = x + 6 - 5 * swing + 9 * cut,
    armY = y - 11 - 6 * swing + 7 * cut + bob
  const angle = -1.14 - 1.05 * swing + 2.52 * cut
  const X = armX + 11 * cos(angle),
    Y = armY + 11 * sin(angle)
  const pal = burning ? venom : mint
  p.bone(x, y - 8, x - 4, y - 2)
  p.bone(x + 1, y - 8, x + 4, y - 2)
  p.dot(x - 5, y - 1, 'k', 5, 2)
  p.dot(x + 3, y - 1, 'k', 5, 2)
  p.bone(x + lean, y - 12, armX, armY)
  p.line(armX - 1, armY - 1, X - 1, Y - 1, 'k', 4)
  p.line(armX, armY, X, Y, burning ? 'G' : 'd', 2)
  p.line(armX, armY, X, Y, burning ? 'Y' : 'W')
  p.line(armX - sin(angle) * 3, armY + cos(angle) * 3, armX + sin(angle) * 3, armY - cos(angle) * 3, 's', 2)
  p.dot(armX, armY, pal[1], 2, 2)
  if (burning) {
    wisps(p, X, Y, t, 3, 9, pal, 5)
    p.star(X, Y, 2 + sin(t * 0.014 + i), pal)
  }
  p.stamp(x - 4 + lean, y - 14 + bob, chest)
  p.bone(x - 4 + lean, y - 12 + bob, x - 6 + lean, y - 7)
  p.bone(x - 6 + lean, y - 7, x - 2 + lean, y - 9)
  p.stamp(x - 5 + lean, y - 23 + bob, skull, burning ? { e: 'Y', t: 'G', d: 'G', s: 'g' } : {})
  if (burning) {
    for (let j = 0; j < 4; j++) {
      const rise = (t / 415 + j * 0.27 + i * 0.2) % 1
      p.dot(
        x + lean - 4 + j * 2 + sin(rise * 4 + j),
        y - 22 + bob - rise * 8,
        rise < 0.4 ? 'G' : 'h',
        1,
        rise < 0.32 ? 4 : 1
      )
    }
  }
}

// Individual slots may join between casts. A kill can end a volley early.
const formation = [
  [31, 83],
  [3, 83],
  [45, 93],
  [17, 94],
  [-11, 93],
]
function army(p, { t, back, hx, hy, ex, ey, summon, paid, aura, slots }, poison) {
  const pal = poison ? venom : mint
  const wave = at(aura, 0, 430)
  if (poison && wave < 1) halo(p, hx, hy - 4, t, 60 * wave, back, pal)
  if (summon < 1220) {
    const size = out(at(summon, 0, 320)) * (1 - smooth(at(summon, 860, 1220)))
    halo(p, hx, hy, t, 33 * size, back, mint)
    if (!back && paid && summon < 490) {
      const h = at(summon, 0, 290)
      p.dot(hx - 16, hy - 20 + 18 * h * h, 'a', 3, 4)
      p.dot(hx - 16, hy - 20 + 18 * h * h, 'H', 2, 3)
      p.burst(hx - 15, hy - 1, at(summon, 290, 490), blood, 9)
    }
  }
  for (const [i, slot] of slots.entries()) {
    const [x, y] = formation[i]
    const power = out(at(slot.rise, 0, 370))
    if (power <= 0) continue
    if (back) {
      p.dot(x - 9, y - 1, 'k', 19, 2)
      halo(p, x, y, t, 11 * power, true, pal)
      if (slot.rise < 540) wisps(p, x, y, t, 10, 21 * power, pal, 7)
      p.clip(y + 1)
      legionary(p, x, y + round(30 * (1 - power)), t, i, poison, slot.attack)
      p.clip(112)
      halo(p, x, y, t, 11 * power, false, pal)
      p.burst(x, y - 3, at(slot.rise, 0, 330), pal, 11, 5)
    }
    if (slot.attack >= 380) continue
    const trail = slot.venom ? venom : mint
    const u = at(slot.attack, 50, 173)
    if (back && u > 0 && u < 1) {
      for (let j = 0; j < 10; j++) {
        const q = max(0, u - j * 0.027)
        const X = mix(x + 12, ex - 3, q),
          Y = mix(y - 14, ey - 25 + i * 3, q) - sin(q * PI) * (34 - i * 6)
        p.line(X, Y - 4 + j * 0.35, X + 3 - j * 0.3, Y + 3 - j * 0.3, trail[j === 0 ? 2 : j < 4 ? 1 : 0], 2)
      }
    }
    if (!back) p.burst(ex - 6, ey - 25 + i * 3, at(slot.attack, 135, 380), trail, 18, 4)
  }
}

// The soul burns away before reaching the caster. Only Death Grip heals.
function drain(p, { t, back, hx, hy, ex, ey }) {
  const u = at(t, 800, 1680)
  const trail = (q) => {
    const v = unit(q),
      k = smooth(v)
    return [mix(ex - 8, hx - 15, k), mix(ey - 22, hy - 20, k) - 39 * sin(PI * v) + 6 * sin(2 * PI * v)]
  }
  if (back) {
    if (t < 1040) halo(p, ex, ey, t, 23 * sin(PI * at(t, 300, 1040)), true, mint)
    const r = sin(PI * at(t, 1230, 1960))
    halo(p, hx - 15, hy - 20, t, 19 * r, true, mint)
    return
  }
  if (t > 380 && t < 845) {
    const y = ey - 22
    p.stamp(ex - 10, y - 4, heart)
    const w = 15 * (1 - at(t, 400, 800))
    p.star(ex - 6 - w, y, 2, mint)
    p.star(ex - 6 + w, y, 2, mint)
  }
  p.burst(ex - 6, ey - 22, at(t, 790, 1140), blood, 14, 8)
  if (t > 800 && t < 1860) {
    for (let layer = 0; layer < 3; layer++)
      for (let i = 64; i >= 0; i--) {
        const q = (t - 800) / 880 - i * 0.0036
        if (q < 0 || q > 1) continue
        const [x, y] = trail(q)
        const w = (64 - i) * 0.08
        if (layer === 0) p.dot(x, y - w, 'm', 3, w * 2 + 1)
        if (layer === 1) p.dot(x, y - w * 0.7 + sin(i * 0.12 + t * 0.01), 't', 2, w + 1)
        if (layer === 2) p.dot(x, y + sin(i * 0.12 + t * 0.01), 'e', 2, 2)
        if (i % 13 === 0) p.dot(x + 2, y - 6 - i * 0.084, 'e', 2, 1)
      }
    const [x, y] = trail(u)
    if (u < 0.9) p.stamp(x - 6, y - 6, wraith)
    else if (u < 1) p.star(x, y, 8 * (1 - u) * 10, mint)
  }
  p.burst(hx - 15, hy - 20, at(t, 1650, 2040), mint, 15)
  if (t > 1670 && t < 2130) wisps(p, hx - 15, hy - 20, t, 7, 16, mint, 6)
}

// A three-piece bone guard. The ribs pivot down in sequence as the core
// seats itself. Impact drives the whole guard back and knocks off chips.
function armor(p, { t, back, hx, hy, hit: age }) {
  const rise = out(at(t, 420, 860)),
    fall = smooth(at(t, 2090, 2480))
  const hit = at(age, 0, 320)
  const knock = sin(PI * out(hit))
  const X = hx + 24 - 4 * knock,
    Y = hy - 21 + round(19 * (1 - rise)) + sin(t * 0.008)
  const size = rise * (1 - fall)
  if (back) {
    if (size < 0.03) return
    halo(p, hx, hy, t, 29 * size, true, violet)
    wisps(p, hx, hy, t, 22, 29 * size, violet, 8)
    return
  }
  halo(p, hx, hy, t, 29 * size, false, violet)
  if (size < 0.03) return
  const width = round(size * 11)
  const h = round(21 * size)
  for (let i = -h; i <= h; i++) {
    const v = i / h
    const left = round(width * (1 - v * v)),
      right = round(width * (0.78 - 0.5 * v * v))
    p.dot(X - left, Y + i, 'v', left + right + 1)
    p.dot(X + right - 3, Y + i, 'p', 3)
    if (hit > 0 && hit < 0.32) p.dot(X + right - 5, Y + i, 'l', 5)
  }
  for (const side of [-1, 1]) {
    const dx = side * width
    const tipX = X + side * width * 0.35,
      tipY = Y - h - 4 * size
    p.bone(tipX, tipY, X + dx, Y - h * 0.38, 4)
    p.bone(X + dx, Y - h * 0.38, X + dx * 0.82, Y + h * 0.45, 4)
    p.bone(X + dx * 0.82, Y + h * 0.45, X, Y + h, 4)
    for (let i = 0; i < 4; i++) {
      const flex = out(at(t, 550 + i * 80, 860 + i * 80))
      const yy = Y + h * (-0.55 + i * 0.32)
      const endX = X + dx * (1 - 0.14 * i)
      p.bone(X, yy + 2, endX, yy - 3 - (1 - flex) * 7)
      p.bone(endX, yy - 3 - (1 - flex) * 7, endX + side * 2, yy + (7 * flex - 6))
    }
  }
  p.bone(X, Y - h * 0.9, X, Y + h * 0.6, 4)
  if (size > 0.4) p.stamp(X - 3, Y - 4, gem)
  if (size > 0.8) p.star(X, Y - 2, 1 + 1.5 * sin(t / 72), violet)
  p.burst(X + width, Y - 3, hit, violet, 25, 13)
  if (hit > 0 && hit < 1)
    for (let i = 0; i < 6; i++) {
      const x = X + width + hit * (7 + i * 3),
        y = Y - 6 - hit * (46 - i * 9) + hit * hit * 35
      p.dot(x, y, 's', 3, 2)
      p.dot(x, y, 'W', 2, 1)
    }
}

function grip(p, { t, back, hx, hy, ex, ey }) {
  if (back) {
    const r = sin(PI * at(t, 300, 2280))
    halo(p, hx, hy, t, r * 18, true, blood)
    return
  }
  p.burst(ex - 8, ey - 20, at(t, 790, 1060), blood, 18, 9)
  const rise = out(at(t, 530, 900)),
    u = smooth(at(t, 995, 1700)),
    burn = smooth(at(t, 1570, 1730))
  const X = mix(ex - 12, hx, u),
    Y = mix(ey + 10 - 30 * rise, hy - 17, u) - 30 * sin(PI * u)
  if (t >= 595 && t < 1700) {
    const flex = smooth(at(t, 750, 1050))
    const size = rise * (1 - burn)
    if (u > 0)
      for (let i = 1; i <= 29; i++) {
        const q = smooth(at(t - 9 * i, 995, 1700))
        const x = mix(ex - 12, hx, q),
          y = mix(ey - 20, hy - 17, q) - 30 * sin(PI * q)
        p.dot(x, y + sin(t * 0.013 + i * 0.32) * 4, 'a', 3, 2)
        p.dot(x, y, 'R', 2, 2)
        p.dot(x, y - 1, 'H', 2, 1)
      }

    for (const side of [-1, 1])
      for (let i = 0; i < 2; i++) {
        const w = side * (10 + i * 4) * size
        const x1 = X + w * 0.65,
          y1 = Y + (6 + i * 3) * size
        const x2 = X + w * (1 - 0.28 * flex),
          y2 = Y - (2 + i * 4) * size
        const x3 = X + w * (1.25 - 0.88 * flex),
          y3 = Y - (8 + i * 2 - 5 * flex) * size
        p.bone(X, Y + 9 * size, x1, y1)
        p.bone(x1, y1, x2, y2)
        p.bone(x2, y2, x3, y3)
      }
    if (t >= 800 && size > 0.38) p.stamp(X - 5, Y - 7, heart)
    if (size > 0.4) p.stamp(X - 3, Y + 7 * size, gem)
  }
  p.burst(hx, hy - 17, at(t, 1670, 1980), blood, 15)
  for (let i = 0; i < 4; i++) {
    const q = at(t, 1690 + i * 93, 2100 + i * 93)
    if (q <= 0 || q >= 1) continue
    const x = hx + (i % 2 ? -1 : 1) * (15 + i * 2),
      y = hy - 10 - q * 31
    p.dot(x - 1, y - 4, 'r', 3, 9)
    p.dot(x - 4, y - 1, 'r', 9, 3)
    p.dot(x, y - 3, 'f', 1, 7)
    p.dot(x - 3, y, 'e', 7, 1)
  }
}

const shade = [
  '...Ww........wd...',
  '...Wwd......wwd...',
  '....wwd....wwd....',
  '....dwWdwddwws....',
  '....kdwwwwddsk....',
  '....kwwwwddsdk....',
  '....dkksddkkks....',
  '....wefkwwkfed....',
  '.....dkkddkkd.....',
  '.....kwdkkdsk.....',
  '......kwdwsk......',
  '......kswsdk......',
  '....nplkkkkupn....',
  '...ulupvllevpun...',
  '..uuunkreffrknpu..',
  '.ulpnvkeffetkvnpu.',
  'ulpnv.kteetrk.vnpu',
  'upnv..vpttpv..vnpu',
]
function lich(p, { t, back, hx, hy, ex, ey, hit: age }) {
  const lift = out(at(t, 370, 990)) * (1 - smooth(at(t, 2100, 2500)))
  const cast = 1 - smooth(at(age, 40, 430))
  const hit = at(age, 65, 455)
  const x = hx - 9 * lift,
    y = hy - 31 - 39 * lift + sin(t * 0.01) * 1.5
  if (back) {
    halo(p, hx, hy, t, 33 * lift, true, violet)
    if (!lift) return
    for (let i = 0; i < 10; i++) {
      const width = 2 + (i % 4)
      const a = i - 4.5
      let px = x + a * 2,
        py = y + 12
      for (let j = 1; j <= 14; j++) {
        const X = x + a * (2 + j * 0.32) + sin(t * 0.009 + j * 0.7 + i * 0.13) * j * 0.34,
          Y = y + 12 + j * (2.2 + sin(i * 14) * 0.75)
        p.line(px, py, X, Y, i % 3 === 2 ? 'u' : i % 2 ? 'n' : 'v', max(1, width - j * 0.23))
        px = X
        py = Y
      }
    }
    for (const side of [-1, 1]) {
      const sx = x + side * 7,
        sy = y + 15
      const X = x + side * (9 + 15 * lift) + cast * 5,
        Y = y + 20 - 14 * lift + side * cast * 6
      p.bone(sx, sy, x + 15 * side, y + 20, 4)
      p.bone(x + 15 * side, y + 20, X, Y, 4)
      for (let j = 0; j < 5; j++) {
        const h = 9 + 4 * sin(j + t / 66)
        p.line(X + j - 2, Y, X + j - 1 + sin(t / 90 + j) * 2, Y - h * 0.72, 'p', 3)
        p.line(X + j - 1, Y, X + j + sin(t / 90 + j) * 2, Y - h * 0.6, 'u', 2)
      }
      p.star(X + 1, Y - 3, 4 + sin(t * 0.014), violet)
    }
    p.stamp(x - 9, y, shade)
    if (lift > 0.74) wisps(p, x, y + 29, t, 28, 27, violet)
  } else {
    halo(p, hx, hy, t, 33 * lift, false, violet)
    if (age < 455) {
      const end = out(at(age, -35, 107))
      for (let layer = 0; layer < 3; layer++)
        for (let i = 0; i < 27; i++) {
          const u = end - i * 0.019
          if (u < 0 || u < hit) continue
          const X = mix(x + 23, ex - 4, u),
            Y = mix(y + 9, ey - 20, u) - sin(PI * u) * 10
          if (layer === 0) p.dot(X, Y, 'p', 5, 6)
          if (layer === 1) p.dot(X, Y, 'u', 4, 4)
          if (layer === 2 && i < 17) p.dot(X, Y + 1, 'L', 4, 2)
        }
    }
    p.burst(ex - 5, ey - 21, hit, violet, 28, 15)
  }
}

const spirit = [
  '...cC...',
  '..cCcij.',
  '.jCCCcci',
  'iCCCCcci',
  'icckckji',
  '.jkkckj.',
  '..jccj..',
  '...jj...',
]
function pact(p, { t, back, hx, hy }) {
  const rise = out(at(t, 260, 700)),
    burn = at(t, 830, 1560)
  if (back) {
    const r = 25 * (rise - burn) + 31 * sin(PI * at(t, 1520, 2200))
    halo(p, hx, 88, t, r, true, frost)
    if (t > 1460 && t < 2180) wisps(p, hx, 88, t, 18, 58, frost, 16)
    return
  }
  const y = hy - 18
  if (t < 1610) {
    for (let i = 0; i < 5; i++) {
      const a = i * 0.64 - 1.28,
        fall = smooth(at(t, 805 + i * 112, 1120 + i * 112))
      if (fall >= 1) continue
      const R = rise * (1 - fall)
      const x = hx + 37 * sin(a + 0.96 * fall) * R
      const py = y - 44 * cos(a + 0.96 * fall) * R - 2 * sin(t / 80 + i)
      p.stamp(x - 4, py - 4, spirit)
      p.dot(x + 2 * sin(a + t * 0.01), py - 6, 'c', 1, 3)
      p.dot(x + sin(a + t * 0.01), py - 7, 'j', 1, 2)
      if (fall > 0) {
        p.line(x, py + 3, x - 3, py + 8, 'c')
        p.star(x, py, 2, frost)
      }
    }
    p.star(hx, y, 8 * burn, frost)
  }
  const hit = at(t, 1530, 2100)
  p.burst(hx, y, hit, frost, 27, 19)
  halo(p, hx, 88, t, 31 * sin(PI * at(t, 1520, 2200)), false, frost)
  if (hit > 0 && hit < 1) {
    const h = round(38 * sin(PI * hit))
    for (let i = 0; i < 7; i++) {
      const x = hx + (i - 3) * 6
      const Y = 87 - out(hit) * 32 + sin(i * 3.5 + hit * 3) * 12
      p.dot(x, Y - h * 0.8, 'j', 1, h * 0.76)
      p.dot(x, Y - h * 0.8, 'c', 1, 3)
    }
  }
}
export function deathFX(c, f) {
  if (f.id !== 'dk_base' && f.id !== 'dk_s3r' && (f.t < 300 || f.t >= 2550)) return
  const p = brush(c)
  const before = c.fillStyle
  switch (f.id) {
    case 'dk_base':
      army(p, f, false)
      break
    case 'dk_s2l':
      drain(p, f)
      break
    case 'dk_s2r':
      armor(p, f)
      break
    case 'dk_s3l':
      grip(p, f)
      break
    case 'dk_s3c':
      lich(p, f)
      break
    case 'dk_s3r':
      army(p, f, true)
      break
    case 'deathknight_passive':
      pact(p, f)
      break
  }
  c.fillStyle = before
}
