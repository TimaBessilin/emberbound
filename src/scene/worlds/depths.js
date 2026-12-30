// Backdrops below the timberline. All coordinates are in the 448 x 224 art grid.
// The still painting also supplies the reflection, sampled in narrow, moving strips.
const W = 448,
  H = 224,
  TAU = 2 * Math.PI
const plates = new Map()

function studio(c) {
  function b(col, x, y, w = 1, h = 1) {
    c.fillStyle = col
    c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h))
  }
  function line(col, x, y, u, v) {
    const n = Math.ceil(Math.max(Math.abs(u - x), Math.abs(v - y))) || 1
    for (let i = 0; i <= n; i++) b(col, x + ((u - x) * i) / n, y + ((v - y) * i) / n)
  }
  // Scan-convert the rock and gem facets. Even the steepest edges stay pixel sharp.
  function facet(col, ...points) {
    const rows = points.filter((_, i) => i % 2)
    for (let y = Math.min(...rows); y < Math.max(...rows); y++) {
      const hits = []
      for (let i = 0; i < points.length; i += 2) {
        const j = (i + 2) % points.length
        const a = points[i + 1],
          z = points[j + 1]
        if (a <= y !== z <= y)
          hits.push(Math.round(points[i] + ((points[j] - points[i]) * (y - a)) / (z - a)))
      }
      hits.sort((a, z) => a - z)
      for (let i = 0; i < hits.length; i += 2) b(col, hits[i], y, hits[i + 1] - hits[i] + 1)
    }
  }
  function wash(top, bottom, ...palette) {
    const g = c.createLinearGradient(0, top, 0, bottom)
    palette.forEach((col, i) => g.addColorStop(i / (palette.length - 1), col))
    b(g, 0, top, W, bottom - top)
  }
  function glow(x, y, r, col) {
    const g = c.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, col)
    g.addColorStop(1, col.slice(0, 7) + '00')
    b(g, x - r, y - r, r * 2, r * 2)
  }
  function disc(col, x, y, r) {
    for (let i = -r; i <= r; i++) {
      const half = Math.round(Math.sqrt(r * r - i * i + r / 2))
      b(col, x - half, y + i, 1 + 2 * half)
    }
  }
  let seed = 47731
  const roll = (n) => Math.floor(((seed = (seed * 16807) % 2147483647) / 2147483647) * n)
  return { b, line, facet, wash, glow, disc, roll }
}

const falls = [
  [23, 66, 14],
  [41, 71, 4],
  [388, 72, 8],
  [402, 59, 17],
  [423, 65, 3],
]

function caverns({ b, line, facet, wash, glow, roll }) {
  wash(0, 165, '#2b2252', '#5361a1', '#3c90a2', '#263960', '#151d3a')
  glow(336, 44, 83, '#5dd8de8c')
  glow(52, 87, 72, '#48cbd790')
  // A series of ever closer, fluted curtains of stone.
  for (let k = 0; k < 3; k++) {
    for (let x = -5; x < W; ) {
      const w = 2 + roll(9 + 2 * k)
      const ceiling = Math.round(19 + 13 * Math.sin(x / 35 + k) + 35 * Math.cos(x / 70))
      const h = Math.max(1, 12 + ceiling + roll(20) - 11 * k)
      const tip = h + roll(24) + (roll(12) ? 0 : 21)
      const tone = ['#514980', '#372e63', '#211d46'][k]
      const rim = ['#6769a0', '#514a7f', '#373266'][k]
      b(tone, x, 0, w, h)
      facet(tone, x, h - 4, x + w, h - 5, x + 2, tip)
      facet(rim, x + w - 2, h - 10, x + w - 1, h, x + 2, tip - 1)
      for (let j = 0; j < w; j += 3) b(rim, x + j, h - 6 - roll(16), 1, 3 + roll(6))
      x += w - 1
    }
  }
  for (const [x, w] of [
    [49, 8],
    [303, 4],
    [331, 17],
    [356, 5],
  ]) {
    facet('#84eff51d', x, 0, x + w, 0, x + w - 27, 109, x - 48, 109)
  }
  for (let k = 0; k < 2; k++) {
    for (let x = 0; x < W; x += 4 + roll(8)) {
      const h = Math.round(75 + 20 * k + 14 * Math.cos(x / 28) + roll(27))
      facet(k ? '#28335a' : '#365284', x - 7, 160, x, h, x + 2, h + 3, x + 7, 160)
    }
  }
  function shelf(x, y, width, depth) {
    const end = x + width
    for (; x < end; ) {
      const w = 4 + roll(10),
        a = y + roll(6)
      b('#161735', x, a, w, depth)
      b('#2e2853', x, a, w - 1, 5 + roll(10))
      b('#504879', x, a, w - 1, 2)
      b('#5985ae', x, a, 1 + roll(w))
      b('#232048', x + 2, a + 9, 2, 8 + roll(16))
      x += w
    }
  }
  // Basalt steps pull the outline away from the central cavern.
  facet('#23234a', 45, 68, 89, 73, 94, 95, 109, 114, 103, 140, 119, 165, 36, 165)
  facet('#1a1b40', 308, 82, 385, 79, 382, 165, 252, 165, 284, 137, 283, 119, 302, 108)
  shelf(-6, 64, 89, 94)
  shelf(308, 76, 150, 82)
  shelf(399, 56, 50, 101)
  for (const [x, y, width] of [
    [284, 120, 46],
    [297, 105, 25],
    [74, 91, 17],
    [92, 131, 14],
    [341, 123, 31],
  ]) {
    for (let j = 0; j < width; ) {
      const w = 3 + roll(7),
        z = y + roll(8)
      b('#141532', x + j, z, w, 163 - z)
      b('#292853', x + j, z, w - 1, roll(17) + 3)
      b('#474678', x + j, z, w - 2)
      b('#406088', x + j, z + 1, 1, roll(17))
      j += w
    }
  }
  for (const [x, top, w] of falls) {
    b('#285289', x, top, w, 165 - top)
    for (let i = 0; i < w; i++) {
      const y = top + roll(3)
      b(['#649fc6', '#3b73ae', '#4d8eba'][roll(3)], x + i, y, 1, 165 - y)
      b('#90e4ee', x + i, y, 1, roll(4))
    }
    glow(x + w / 2, 155, 29, '#7bdfff79')
  }
  // Oblique prismatic shafts. Distinct cap, core, cleavage and lower facets.
  function shard(x, y, dx, h, w) {
    const a = x + dx,
      z = y - h,
      p = z + w * 2,
      q = a - Math.round(dx / 4)
    facet('#20519a', x - w, y, q - w, p, a, z, q + w, p - 4, x + w, y)
    facet('#229fc3', x - w, y, q - w, p, q + 1, p + 3, x + 1, y)
    facet('#57edde', q - w, p, a, z, q, p + 3)
    facet('#a6fff3', a, z, q + w, p - 4, q, p + 3)
    facet('#45b8d9', q + w, p - 4, q, p + 3, x + w, y - 3)
    facet('#1555a18a', x - w, y, q + w, p, x + w, y)
    line('#d8ffff', a, z, q - w, p)
    line('#78f7f0', q - w, p, x - w, y - 2)
    line('#b0ffef', q, p + 3, q + w, p - 4)
    line('#5ae1f3', q, p + 3, x + 1, y - 2)
    line('#79f4f27d', q - w + 1, p + 5, q - 1, p + 2)
  }
  for (const [x, y, s] of [
    [52, 68, 0.61],
    [435, 59, 0.55],
    [339, 79, 1],
    [11, 151, 0.55],
    [411, 155, 0.38],
  ]) {
    glow(x, y - 25 * s, 48 * s, '#47ffef99')
    for (const [a, dx, h, w] of [
      [-10, -22, 36, 7],
      [14, 15, 48, 7],
      [0, -3, 63, 10],
      [9, 24, 28, 6],
      [-14, -25, 17, 5],
      [-7, -10, 27, 5],
      [5, 4, 20, 4],
    ]) {
      shard(x + Math.round(a * s), y, Math.round(dx * s), Math.round(h * s), Math.round(w * s))
    }
    glow(x, y - 42 * s, 23 * s, '#82ffff6b')
    shelf(x - Math.floor(25 * s), y - 5, 49 * s, 15)
  }
  for (const [x, h, dir] of [
    [0, 180, 1],
    [447, 173, -1],
  ]) {
    for (let i = 0; i < 16; i++) {
      const z = Math.round(h / (1 + i / 5)) + roll(14)
      b('#10122c', x + dir * i, 0, 1, z)
      b('#36315e', x + dir * i, z, 1, roll(8))
    }
  }
  wash(83, 164, '#17173000', '#0e12307d', '#21466b72')
}

// The last bridge of the drowned city. The sun sits in the one complete arch.
const flags = [
  [13, 22, 14, 69],
  [273, 50, 9, 37],
  [378, 50, 9, 45],
  [428, 26, 14, 81],
]
function ruins({ b, line, facet, wash, glow, disc, roll }) {
  wash(0, 154, '#512f57', '#b75b62', '#f29863', '#ffd697', '#e79472', '#8d5c71')
  glow(331, 59, 108, '#ffaa57d9')
  glow(331, 59, 52, '#ffef8dc9')
  disc('#fff3bd', 331, 59, 18)
  for (let i = 0; i < 34; i++) {
    const x = roll(W),
      y = roll(80),
      w = 12 + roll(58)
    for (let j = 0; j < w; j++) {
      const h = Math.round((4 + 2 * Math.cos(j / 4) + Math.cos(j / 2)) * Math.sin((j / w) * Math.PI))
      b(y > 48 ? '#fca16a60' : '#ffa76b40', x + j, y - h, 1, h)
    }
    b('#ffd18b73', x + 8, y, w - 5)
  }
  for (let k = 0; k < 2; k++) {
    for (let i = 0; i < 65; i++) {
      const x = roll(W),
        w = 3 + roll(12),
        y = 77 + k * 17 + roll(38)
      const col = k ? '#a96268' : '#d17c68'
      b(col, x, y, w, 154 - y)
      if (roll(3)) {
        b(col, x - 1, y - 2, w + 2, 3)
        b('#ffb476', x, y - 3, w)
      } else {
        facet(col, x - 2, y, x + (w >> 1), y - 12, x + w + 1, y)
        b(col, x + (w >> 1), y - 15, 1, 8)
      }
    }
  }
  for (let x = -8; x < W; x += 23) {
    if (x > 294 && x < 350) continue
    b('#7d485b', x, 100, 5, 54)
    b('#7d485b', x, 99, 23, 6)
    b('#e08a61', x, 98, 23)
    for (let j = 0; j < 7; j++) {
      const w = Math.ceil((7 - j) ** 2 / 7)
      b('#7d485b', x + 5, 104 + j, w)
      b('#7d485b', x + 23 - w, 104 + j, w)
    }
  }
  function ivy(x, y, n, depth) {
    for (let i = 0; i < n; i++) {
      const h = 1 + roll(depth)
      b('#272834', x + i, y, 1, h)
      b('#455244', x + i, y - 2, 1, roll(6))
      if (roll(2)) b('#958246', x + i, y - 3, 2)
      for (let j = 1; j < h; j += 3) b('#4c493e', x + i - roll(2), y + j, 2)
    }
  }
  function pillar(x, y, w, side) {
    const rim = side < 0 ? x : x + w - 1
    b('#302436', x, y, w, 154 - y)
    for (let j = y; j < 153; j += 11) {
      b('#533449', x + 1, j, w - 2, 10)
      b('#764151', rim - side * 4, j, side * 5, 10)
      b('#db8055', rim, j, 1, 9)
      for (let i = 2; i < w - 3; i += 4) {
        b('#382738', x + i, j + 1, 2, 10)
        b('#86504f', x + i + 2, j, 1, 9)
      }
      b('#362436', x + roll(w - 4), j, 3)
    }
    for (const [a, d, h] of [
      [0, 5, 5],
      [5, 3, 4],
      [10, 1, 2],
      [17, 1, 2],
      [140 - y, 3, 6],
      [146 - y, 5, 8],
    ]) {
      b('#281e32', x - d, y + a, w + 2 * d, h)
      b('#714051', x - d + 1, y + a + 1, w + 2 * d - 2, h - 2)
      b('#e08c53', rim + side * d, y + a, 1, h)
      b('#b3694f', x - d, y + a, w + 2 * d)
    }
  }
  function arch(x, y, r, d, from, to) {
    // Alternating weathered voussoirs, chipped joints and a gold inner fillet.
    for (let i = from; i < to; i++) {
      const a = Math.PI * (1 - i / 17),
        z = Math.PI * (1 - (i + 1) / 17)
      const pt = (angle, length) => [
        Math.round(x + Math.cos(angle) * length),
        Math.round(y - Math.sin(angle) * length),
      ]
      const outer = r + d + roll(3) + (i === 8 ? 3 : 0)
      facet('#332339', ...pt(a, r), ...pt(z, r), ...pt(z, outer), ...pt(a, outer))
      facet(
        ['#65374a', '#79434b', '#503147'][roll(3)],
        ...pt(a - 0.02, r + 3),
        ...pt(z, r + 3),
        ...pt(z, outer - 2),
        ...pt(a - 0.02, outer - 2)
      )
      line('#f1a354', ...pt(a, r), ...pt(z, r))
      line('#ae5a45', ...pt(a, r + 2), ...pt(z, r + 2))
      line('#b06249', ...pt(a, outer - 2), ...pt(z, outer - 2))
    }
  }
  arch(226, 51, 44, 15, 13, 17)
  arch(330, 51, 44, 15, 0, 17)
  arch(434, 51, 44, 15, 0, 4)
  pillar(269, 45, 17, 1)
  pillar(374, 45, 17, -1)
  pillar(224, 75, 18, 1)
  pillar(74, 42, 24, 1)
  pillar(150, 83, 22, 1)
  facet('#392435', 69, 45, 80, 26, 89, 28, 96, 43)
  arch(87, 26, 51, 22, 0, 3)
  pillar(3, 15, 32, 1)
  pillar(418, 18, 33, -1)
  for (const [x, y, n, d] of [
    [6, 12, 31, 38],
    [73, 40, 21, 18],
    [223, 74, 14, 16],
    [258, 15, 25, 19],
    [285, 47, 6, 15],
    [359, 12, 17, 17],
    [390, 46, 6, 18],
    [411, 16, 29, 42],
  ]) {
    ivy(x, y, n, d)
  }
  for (const [x, y] of [
    [330, 5],
    [277, 32],
    [383, 32],
  ]) {
    facet('#ad6047', x - 4, y, x, y - 6, x + 4, y, x, y + 7)
    facet('#ffb850', x - 3, y, x, y - 4, x + 3, y, x, y + 5)
    b('#743348', x - 1, y - 1, 3, 3)
  }
  wash(69, 154, '#2d213500', '#46304780', '#39293ed6')
  glow(331, 65, 44, '#ffbc4937')
}

function abyss({ b, line, facet, wash, glow, disc, roll }) {
  wash(0, 181, '#220f27', '#852039', '#ef4a2e', '#9c1d31', '#47152a', '#e1381d')
  glow(322, 43, 100, '#ff6023c7')
  // Corona eruptions behind the accelerated solar wind.
  for (let i = 0; i < 255; i++) {
    const a = roll(628) / 100,
      len = 26 + roll(12) + (roll(8) ? 0 : roll(21))
    line(
      '#ffbe522e',
      322 + Math.cos(a) * 23,
      43 + Math.sin(a) * 23,
      322 + Math.cos(a) * len,
      43 + Math.sin(a) * len
    )
  }
  glow(322, 43, 46, '#ffce54')
  disc('#ff942a', 322, 43, 27)
  disc('#ffe397', 322, 43, 25)
  disc('#ff7230', 322, 42, 24)
  disc('#291125', 322, 42, 23)
  disc('#150e22', 322, 41, 22)
  for (let i = 0; i < 154; i++) {
    const x = roll(W),
      y = roll(87)
    if (Math.abs(x - 314) < 41 && y < 66) continue
    const w = 9 + roll(42)
    b('#40102554', x, y, w, 1 + roll(3))
    b('#ff763735', x + 8, y + 2, w)
  }
  for (let k = 0; k < 2; k++) {
    for (let x = -14; x < W; x += 4 + roll(13)) {
      const y = 73 + roll(38) + k * 24
      facet(k ? '#50142b' : '#842032', x - 10, 179, x - 2, y + 20, x + 9, y, x + 5, y + 23, x + 15, 179)
    }
  }
  function tower(x, y, w, h, dir) {
    const dark = '#180f25'
    const left = x - w,
      right = x + w,
      rim = x + dir * w
    facet(dark, left, y, right, y, right, y + h, x - 3, y + h + w * 2, left, y + h - 4)
    facet('#4d1730', x, y, rim, y, rim, y + h - 1, x, y + h + 8)
    for (let i = 0; i < 3; i++) {
      const a = x + (i - 1) * (w - 3),
        z = y - 9 - (i === 1 ? w * 2 : roll(9))
      facet(dark, a - 5, y + 6, a, z, a + 5, y + 6)
      line('#cd422a', a, z + 1, a + dir * 5, y + 5)
    }
    for (let i = 0; i < h; i += 13) {
      b(dark, left - 2, y + i, 2 * w + 5, 3)
      b('#a83127', rim - dir * 7, y + i, dir * 10)
      for (let j = -w + 3; j < w; j += 5) {
        if (roll(4) === 0) continue
        b('#9d2129', x + j, y + i + 5, 2, 5)
        b('#ff6824', x + j, y + i + 6, 1, 3)
      }
    }
    b('#ea5326', rim, y + 3, 1, h - 4)
    for (let i = 0; i < 7; i++) {
      const a = left + roll(w * 2),
        z = y + h + roll(w) + 3
      facet(dark, a - 2, z, a, z - 4, a + 2, z, a - 1, z + 5)
    }
  }
  tower(60, 38, 14, 71, 1)
  tower(98, 28, 10, 36, 1)
  tower(265, 57, 11, 36, 1)
  tower(383, 34, 13, 65, -1)
  tower(411, 70, 9, 51, -1)
  function chain(x, y, dx, dy, n) {
    for (let i = 0; i < n; i++, x += dx, y += dy) {
      if (i % 2) {
        line('#100d1c', x - dx * 0.65, y - dy * 0.65, x + dx * 0.65, y + dy * 0.65)
        line('#100d1c', x - dx * 0.65 + 1, y - dy * 0.65, x + dx * 0.65 + 1, y + dy * 0.65)
        line('#92283a', x + 2, y, x + dx + 2, y + dy)
      } else {
        for (let j = -5; j <= 5; j++) {
          const mid = x + Math.round((j * dx) / dy),
            w = Math.abs(j) > 3 ? 3 : 4
          b('#100c1c', mid - w, y + j, Math.abs(j) > 3 ? w * 2 + 1 : 3)
          b('#100c1c', mid + w - 2, y + j, 3)
          b('#9b3341', mid + w, y + j)
        }
        b('#f06831', x + 2, y + 4, 3)
      }
    }
  }
  chain(117, -6, -5, 6, 27)
  chain(217, -9, 3, 6, 12)
  chain(376, -8, 4, 6, 22)
  chain(443, -9, -1, 6, 14)
  for (const side of [0, 1]) {
    for (let i = 0; i < 8; i++) {
      const x = side ? W - i * 7 : i * 7,
        y = 65 + i * 13 + roll(25)
      facet('#140e21', x - 12, 181, x - 6, y + 12, x + 3, y, x + 9, 181)
      line('#812036', x + 3, y, x + 5, y + 21)
      b('#ec3d21', x + 2, y + 24, 1, roll(18))
    }
  }
  wash(73, 181, '#130d1f00', '#1e1027bc', '#4b1024a9', '#fe421679')
}

function painting(zone) {
  const plate = document.createElement('canvas')
  plate.width = W
  plate.height = H
  const p = studio(plate.getContext('2d'))
  ;[caverns, ruins, abyss][zone - 2](p)
  const y = [165, 154, 181][zone - 2]
  const { wash, b, roll, glow } = p
  if (zone === 2) wash(y, H, '#315479', '#112143', '#0a1129')
  if (zone === 3) wash(y, H, '#b75d51', '#58314c', '#201d33')
  if (zone === 4) {
    wash(y, H, '#ffc146', '#ec3719', '#751320', '#210f1e')
    for (let i = 0; i < 230; i++) {
      const z = y + roll(H - y)
      b(roll(3) ? '#ffb22970' : '#80152980', roll(W), z, 3 + roll(21))
    }
    glow(345, 205, 59, '#ff46085c')
  }
  return { plate, y }
}

function tide(c, p, zone, plate, y, f) {
  const { b, roll, facet } = p
  const a = f * TAU
  c.globalAlpha = zone === 4 ? 0.19 : 0.52
  for (let i = 0; i < H - y; i++) {
    const drift = Math.round(Math.sin(a * 3 + i * 0.68) * 2 + Math.cos(a * 2 - i * 1.82) * i * 0.13)
    c.drawImage(plate, 0, y - 1 - i * 2, W, 1, drift, y + i, W, 1)
  }
  c.globalAlpha = 1
  for (let i = 0; i < 160; i++) {
    const x = roll(W),
      z = y + roll(H - y),
      w = 1 + roll(14)
    const phase = Math.cos(a * 3 + i)
    const focus = Math.abs(x - 328) < 35 || (zone === 2 && (x > 394 || x < 54))
    const lit = zone === 2 ? '#66e8fa' : zone === 3 ? '#ffd07c' : '#ffca4b'
    c.globalAlpha = (focus ? 0.58 : 0.18) * (0.6 + 0.4 * phase)
    b(lit, x + Math.sin(a * 2 + i) * 3, z, w + phase * 3)
  }
  c.globalAlpha = 1
  if (zone === 4) {
    // Rafts of cooling slag, rim-lit from beneath.
    for (let i = 0; i < 38; i++) {
      const x = roll(W),
        z = y + 5 + roll(H - y - 5),
        w = 5 + roll(28)
      const u = x + Math.sin(a + i) * 3
      b('#fd6821', u - 3, z, w + 5)
      b('#641429', u, z, w, 2)
      b('#371128', u + 3, z - 1, w - 4, 2)
      b('#ffab30', u, z + 2, w / 2)
    }
  }
  // Broken escarpments frame the open water.
  const edge = ['#3a4872', '#814353', '#f65421'][zone - 2]
  for (const side of [0, 1]) {
    for (let i = 0; i < 19; i++) {
      const x = side ? W - i * 8 : i * 8
      const z = Math.min(H + 1, 190 + i * 2 + roll(10))
      facet('#100f21', x - 16, H, x - 10, z + 4, x - 3, z, x + 4, z, x + 13, H)
      b(edge, x - 3, z, 7)
      b('#291d35', x - 6, z + 2, 10, 2)
      if (zone === 3) {
        for (let j = 0; j < 5; j++) {
          const h = 2 + roll(11)
          const dx = Math.sin(2 * a + i) * 1.5
          b('#161326', x + j - 3, z + 1, 1, 2 - h)
          b('#161326', x + j - 3 + dx, z + 3 - h, 1, 3)
          if (j === 2) b('#994649', x + j - 3 + dx, z - h, 2, 4)
        }
      }
    }
  }
}

function caveLight({ b, glow, roll }, f) {
  for (const [x, top, w] of falls) {
    for (let j = 0; j < 22; j++) {
      const u = x + roll(w),
        h = 3 + roll(11)
      const z = top + (165 - top - h) * ((f * (5 + roll(4)) + j / 22) % 1)
      b('#a6ffff6d', u, z, 1, h)
      b('#d2ffff9b', u, z + h)
      const v = (f * 8 + j / 22) % 1
      b('#a0d9f580', u - 5 + roll(11), 164 - Math.sin(v * Math.PI) * roll(6), 2)
    }
  }
  for (const [x, top] of [
    [65, 77],
    [38, 96],
    [392, 78],
    [429, 94],
  ]) {
    const v = (f * 4 + x / 45) % 1
    if (v < 0.68) {
      const y = top + (165 - top) * (v / 0.68) ** 2
      b('#b8f3ff', x, y, 1, 3)
    } else {
      const w = (v - 0.68) * 30
      b('#6dc6de', x - w, 166, w * 2)
      b('#478bbe', x - w / 2, 168, w)
    }
  }
  for (const [x, y] of [
    [336, 16],
    [307, 43],
    [354, 34],
    [364, 61],
    [50, 30],
    [434, 26],
    [12, 122],
  ]) {
    const s = Math.cos(f * TAU * 3 + x)
    glow(x, y, 14 + s * 3, '#55fff650')
    if (s > 0.62) {
      const w = Math.round((s - 0.62) * 8)
      b('#82fafd', x - w, y, w * 2 + 1)
      b('#82fafd', x, y - w, 1, w * 2 + 1)
      b('#ffffff', x, y)
    }
  }
}

function banners({ b }, f) {
  for (const [x, y, w, h] of flags) {
    b('#381e2b', x - 4, y - 2, w + 8, 3)
    b('#efad53', x - 3, y - 2, w + 6)
    for (let j = 0; j < h; j++) {
      const z = j / h,
        a = f * TAU * 2 - z * 6 + x
      const left = x + Math.round(Math.sin(a) * z * 3)
      const cut = Math.max(0, Math.floor(((j - h + 9) * w) / 18))
      const width = w - 2 * cut
      b('#4d1831', left + cut, y + j, width)
      b('#912b38', left + cut + 1, y + j, width - 2)
      b('#c64a34', left + cut + 2, y + j, 1)
      b('#69203a', left + Math.floor(w / 2 + Math.sin(a)), y + j, 2)
      b('#d38a44', left + cut, y + j)
      b('#f0a94e', left + w - 1 - cut, y + j)
      const center = left + Math.floor(w / 2)
      const d = Math.floor(Math.abs(j - h * 0.36) / 2)
      if (d < 4) {
        b('#ffc160', center - 3 + d, y + j)
        b('#ffc160', center + 3 - d, y + j)
        if (d === 0) b('#fff0ae', center, y + j)
      } else if (d < 7) b('#ffb351', center, y + j)
    }
  }
  for (let i = 0; i < 5; i++) {
    const x = Math.round(283 + f * 116 - i * 8),
      y = Math.round(48 - i * 3 + Math.sin(f * TAU + i) * 3)
    if (x < 287 || x > 373 || (x - 330) ** 2 + (y - 51) ** 2 > 40 ** 2) continue
    const flap = Math.round(Math.sin(f * TAU * 10 + i) * 1.2)
    b('#48273a', x, y, 2)
    b('#48273a', x - 2, y + flap, 2)
    b('#48273a', x + 2, y + flap, 2)
  }
}

function cinders({ b, glow, roll }, f) {
  const a = f * TAU
  for (let i = 0; i < 13; i++) {
    const angle = i * 6.51 + a
    const r = 25 + Math.sin(a * 4 + i) * 2
    glow(322 + Math.cos(angle) * r, 43 + Math.sin(angle) * r, 9, '#ff612a61')
  }
  for (let i = 0; i < 99; i++) {
    const v = (f * (1 + roll(3)) + i / 99) % 1
    const x = roll(W) + Math.sin(a * 3 + i) * 6,
      y = 201 - v * (42 + roll(152))
    b(v > 0.75 ? '#b33224' : '#ff8629', x, y, 1, 1 + roll(2))
    if (i % 6 === 0) glow(x, y, 6, '#ff431973')
  }
  for (let j = 0; j < 12; j++) {
    const x = roll(W),
      v = (f * 3 + j / 12) % 1
    for (let i = 0; i < 5; i++) {
      b('#ffb531', x + (i - 2) * v * 6, 187 - Math.sin(v * Math.PI) * (8 + roll(11)), 1, 2)
    }
  }
}

export function drawDepths(c, zone, t) {
  if (!plates.has(zone)) plates.set(zone, painting(zone))
  const { plate, y } = plates.get(zone)
  const f = (t % 9600) / 9600
  const p = studio(c)
  c.save()
  c.drawImage(plate, 0, 0)
  tide(c, p, zone, plate, y, f)
  if (zone === 2) caveLight(p, f)
  if (zone === 3) banners(p, f)
  if (zone === 4) cinders(p, f)
  c.restore()
}
