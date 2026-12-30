// Painted behind the island. Trees, fields and buildings are cached at stage resolution.
// Moving details are drawn on the same integer grid, including the mill's sailcloth.
const W = 448,
  H = 224
const { sin, cos, PI, round, floor, abs } = Math
const cached = []

function brushes(c, seed) {
  const roll = (n) => floor(((seed = (seed * 16807) % 2147483647) / 2147483647) * n)
  function b(color, x, y, w = 1, h = 1) {
    c.fillStyle = color
    c.fillRect(round(x), round(y), round(w), round(h))
  }
  function line(color, x, y, ...pts) {
    for (let i = 0; i < pts.length; i += 2) {
      const dx = pts[i] - x,
        dy = pts[i + 1] - y
      const steps = Math.max(1, Math.ceil(abs(dx)), Math.ceil(abs(dy)))
      for (let j = 0; j <= steps; j++) b(color, x + (dx * j) / steps, y + (dy * j) / steps)
      x += dx
      y += dy
    }
  }
  function poly(color, ...p) {
    let min = H,
      max = 0
    for (let i = 1; i < p.length; i += 2) {
      min = Math.min(min, round(p[i]))
      max = Math.max(max, round(p[i]))
    }
    for (let y = min; y <= max; y++) {
      const xs = []
      for (let i = 0, k = p.length - 2; i < p.length; k = i, i += 2) {
        const a = p[k + 1],
          z = p[i + 1]
        if (a > y !== z > y) xs.push(round(p[k] + ((y - a) / (z - a)) * (p[i] - p[k])))
      }
      xs.sort((a, z) => a - z)
      for (let j = 0; j < xs.length; j += 2) b(color, xs[j], y, xs[j + 1] - xs[j] + 1)
    }
  }
  function oval(col, x, y, w, h) {
    for (let i = -h; i <= h; i++) {
      const r = round(w * Math.sqrt(1 - (i / (h + 0.25)) ** 2))
      b(col, x - r, y + i, 2 * r + 1)
    }
  }
  function ramp(h, ...colors) {
    const g = c.createLinearGradient(0, 0, 0, h)
    colors.forEach((col, i) => g.addColorStop(i / (colors.length - 1), col))
    return g
  }
  function glow(x, y, r, color) {
    const g = c.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, color)
    g.addColorStop(1, color.slice(0, 7) + '00')
    b(g, x - r, y - r, 2 * r + 1, 2 * r + 1)
  }
  return { b, line, poly, oval, ramp, glow, roll }
}

function dusk({ b, glow, ramp, roll, oval }) {
  b(ramp(78, '#121b44', '#2e4381', '#7366a0', '#da808c', '#ffce8c'), 0, 0, W, H)
  glow(278, 30, 98, '#fba9904f')
  for (let i = 0; i < 194; i++) {
    const x = roll(W),
      y = roll(49)
    b(['#828fc6', '#5f71a7', '#fbe8be', '#b7b8dd'][roll(4)], x, y)
  }
  glow(278, 30, 49, '#ffe29666')
  glow(278, 30, 28, '#ffda7d94')
  oval('#ffcf86', 278, 30, 19, 19)
  oval('#ffedab', 278, 29, 19, 18)
  oval('#fff5c2', 277, 27, 17, 16)
  for (const [x, y, w, h] of [
    [266, 24, 4, 2],
    [270, 27, 2, 2],
    [268, 20, 2, 1],
    [288, 36, 3, 2],
    [284, 39, 3, 1],
    [293, 29, 1, 1],
    [274, 17, 1, 1],
  ])
    oval('#f9d791ab', x, y, w, h)

  // Sculpt the lit lower edges in successive banks, leaving bands of sky in between.
  function cloud(x, y, w, h, pal) {
    const bumps = Array.from({ length: 13 }, () => [roll(w), 3 + roll(w / 4), 0.15 + roll(90) / 100])
    for (let i = 0; i < w; i++) {
      let d = 0
      for (const [cx, r, a] of bumps) d = Math.max(d, a * Math.sqrt(Math.max(0, 1 - ((i - cx) / r) ** 2)))
      const top = round(h * d * sin((i * PI) / w))
      const low = round(sin(i / 8) + 1.4 * cos(i / 13))
      if (top > 0) {
        b(pal[0], x + i, y - top, 1, top + low + 2)
        b(pal[1], x + i, y - round(top * 0.4), 1, round(top * 0.4) + low + 2)
        if (sin(i / 5) + cos(i / 11) > -0.6) b(pal[2], x + i, y + low, 1, 1 + roll(2))
      }
    }
    for (let i = 0; i < w / 7; i++) b(pal[roll(3)], x - 10 + roll(w), y + roll(7) - 2, 3 + roll(15))
  }
  const purple = ['#414478', '#815987', '#dd8e93']
  const lilac = ['#99668d', '#c17789', '#ffb183']
  cloud(-37, 35, 159, 29, purple)
  cloud(-47, 42, 142, 18, ['#605287', '#945e87', '#f39982'])
  cloud(396, 23, 94, 25, purple)
  cloud(121, 28, 77, 8, ['#434b82', '#68568d', '#9b6d99'])
  cloud(125, 50, 151, 19, lilac)
  cloud(367, 49, 124, 22, lilac)
  cloud(399, 54, 89, 14, ['#8b547f', '#bb6881', '#ffbd86'])
  cloud(280, 46, 44, 5, lilac)
  for (let i = 0; i < 110; i++) {
    const y = 52 + roll(21)
    b(roll(2) ? '#ffbd896b' : '#ffdd9877', roll(W), y, 4 + roll(26))
  }
}

function fields({ b, glow, roll, line, oval, ramp }) {
  for (let layer = 0; layer < 3; layer++) {
    const col = ['#98617e', '#5a4c7b', '#363b62'][layer]
    for (let x = 0; x < W; x++) {
      const u = x + 123 * layer
      const y = round(67 + layer * 11 - 8 * sin(u / 31) - 3 * sin(u / 13) + 1.5 * cos(u / 4) + roll(2))
      b(col, x, y, 1, H - y)
      if (layer === 0 && sin(x / 6) > 0) b('#e99787', x, y, 1, 1 + roll(2))
      if (layer === 2 && roll(2)) b(col, x, y - roll(6), 2, 6)
    }
  }

  // Terraces run across the valley. The silver river narrows on every return bend.
  const fieldTop = (x) => round(76 + 10 * (1 - cos((x - 356) / 44)) + 4 * sin((x - 355) / 27))
  const hills = ['#55517a', '#39436d', '#3a4165', '#434671', '#374164', '#343e67', '#242d52', '#222b4e']
  const crops = ['#9061862b', '#9b885843', '#6e6d9b29', '#3a52624a']
  for (let k = 0; k < hills.length; k++) {
    for (let x = 0; x < W; x++) {
      const y = k ? round(83 + 18 * k + 9 * sin(x / 46 + k * 3) + 3 * cos(x / 20 + k)) : fieldTop(x)
      b(hills[k], x, y, 1, H - y)
      if (k === 0 || k > 1) {
        b(k ? '#666088' : '#ce8881', x, y, 1, 1 + roll(2))
        if (roll(5) === 0) b(k ? '#444e79' : '#ac7684', x, y + 2, 2 + roll(3))
        if (roll(12) === 0) b('#202d51', x, y - 3, 1, 5)
      }
      if (x < 68 || x > 376 || k > 4) {
        const band = floor((x + k * 37) / 32)
        b(crops[band % 4], x, y + 3, 1, 10 + round(sin(x / 13) * 2))
      }
      if (x % 4 === 0 && (x < 68 || x > 376 || k > 4)) {
        const ox = (k % 2 ? -1 : 1) * (3 + floor((x % 89) / 20))
        line('#a78eb82a', x, y + 3, x + ox, y + 14)
      }
      if (roll(20) === 1 && k > 0) {
        oval('#252d50', x, y - 1, 2, roll(3) + 2)
        b('#3b456e', x - 1, y - 2, 2)
      }
    }
  }
  const river = (y) => round(183 + 30 * sin(y / 8) + (y - 150) * 0.21)
  for (let y = 126; y < H; y++) {
    const width = round(5 + (y - 126) / 3.6)
    b('#4a507e', river(y) - width, y, width * 2)
    b('#9990b7', river(y) - roll(width), y, 4 + roll(width))
  }
  function cottage(x, y, h) {
    const w = h + roll(3)
    b('#151e39', x - w, y - h, 2 * w, h)
    b('#423353', x - w + 1, y - h, w - 1, h - 1)
    for (let j = 0; j < h; j++) {
      b('#1b1f3c', x - j, y - 2 * h + j, w + j + 1)
      b('#854961', x - j - 1, y - 2 * h + j, w)
      b('#ce7460', x - j - 1, y - 2 * h + j, 2)
    }
    b('#171c36', x + w - 3, y - 2 * h, 1, 4)
    for (let j = 0; j < w * 2 - 2; j += 3)
      if (roll(4)) b('#ffb769', x - w + 1 + j, y - h + 1, 1, h > 4 ? 2 : 1)
    glow(x, y - h + 1, h * 2, '#ff712e42')
  }
  for (const [cx, cy, n] of [
    [26, 129, 7],
    [408, 119, 5],
    [66, 184, 13],
    [381, 179, 13],
    [289, 209, 8],
    [127, 203, 5],
  ]) {
    for (let i = 0; i < n; i++) cottage(cx + roll(58) - 29, cy + i * 2, 3 + roll(4))
  }

  // Long strips of mist pick out the roofs under the island.
  for (const [x, y] of [
    [90, 157],
    [355, 155],
    [192, 186],
  ]) {
    glow(x, y, 72, '#bc9cca38')
    for (let j = 0; j < 9; j++) b('#a691bf26', x - 37 + roll(71), y + roll(9), 11 + roll(26))
  }
  // Pine spires and hawthorn thickets frame the river.
  for (let k = 0; k < 2; k++) {
    for (let i = 0; i < 74; i++) {
      const x = roll(W),
        h = 6 + roll(15) + Math.max(0, 57 - Math.min(x, W - x))
      const y = 220 + 11 * k - h + roll(11)
      const dark = k ? '#0c1229' : '#161d3b'
      for (let j = 0; j < h + 10; j++) {
        const w = floor(j * (0.11 + 0.12 * ((j % 7) / 7)))
        b(dark, x - w, y + j, 1 + 2 * w, 2)
        if (roll(3) === 0) b(k ? '#292b49' : '#36395a', x + (x < 224 ? w : -w), y + j, 2)
      }
    }
  }
  b(ramp(H, '#12132b00', '#12132b00', '#17163300', '#16193711', '#080e2561'), 0, 0, W, H)
}

function mill({ b, poly, glow, line, roll, oval }) {
  const ink = '#211e37',
    eave = '#904357'
  for (const x of [309, 313, 320, 372, 375, 391, 398, 405]) {
    const y = 78 + floor(abs(x - 350) / 8)
    const h = 5 + roll(10)
    b(ink, x, y - h, 1, h)
    oval('#24253e', x, y - h, 2, h - 4)
    b('#895475', x - 2, y - h, 1, 3)
  }
  b(ink, 351, 64, 22, 13)
  b('#744659', 360, 66, 10, 10)
  poly(ink, 349, 56, 364, 56, 375, 66, 349, 66)
  poly('#96445b', 350, 57, 363, 57, 369, 63, 350, 62)
  line('#ffac6d', 350, 56, 364, 56, 368, 60)
  b(ink, 363, 52, 3, 6)
  b('#c46a63', 363, 53, 1, 3)
  b(ink, 362, 51, 5, 2)
  b('#ffb359', 363, 68, 2, 3)
  b('#ffda82', 366, 68, 2, 3)
  glow(365, 70, 9, '#ff6c2964')
  poly(ink, 335, 39, 353, 39, 359, 77, 329, 77)
  poly('#553350', 336, 42, 349, 42, 351, 75, 331, 75)
  poly('#b66a62', 336, 43, 344, 43, 343, 75, 331, 75)
  line('#ed9864', 335, 46, 331, 74)
  for (let i = 0; i < 19; i++) b('#714258', 336 + roll(7), 47 + roll(27), roll(3) + 1)
  for (const y of [47, 60]) {
    b(ink, 333 - (y === 60 ? 2 : 0), y, 23 + (y === 60 ? 4 : 0), 3)
    b('#b4675b', 332, y, 19)
    b('#d6785c', 332, y, 6)
  }
  b(ink, 333, 42, 3, 19)
  b(ink, 344, 42, 2, 34)
  b(ink, 351, 42, 2, 34)
  line(ink, 335, 49, 344, 59, 351, 50)
  b(ink, 338, 51, 5, 7)
  b('#ff9f4c', 339, 52, 3, 5)
  b('#ffda73', 339, 53, 2, 3)
  glow(340, 54, 8, '#ff6d1e80')
  b(ink, 335, 67, 6, 9)
  b('#fb9258', 336, 68, 4, 7)
  b('#ffd580', 336, 69, 2, 6)
  b(ink, 343, 21, 1, 7)
  b('#ffe597', 343, 21)
  poly(ink, 330, 44, 336, 36, 343, 24, 350, 35, 357, 40, 359, 45)
  poly(eave, 331, 42, 337, 36, 343, 25, 345, 36, 352, 42)
  line('#ffb76e', 332, 41, 337, 35, 343, 25)
  line('#da675b', 334, 41, 340, 35, 343, 28)
  b(ink, 329, 43, 30, 3)
  b('#ffb361', 330, 43, 14)
  b('#a4544a', 344, 43, 12)
  for (let i = 0; i < 90; i++) {
    const x = 306 + roll(92)
    const y = round(76 + 10 * (1 - cos((x - 356) / 44)) + 4 * sin((x - 355) / 27))
    b('#322a47', x, y - roll(2), 2, 3)
    if (roll(4) === 0) b('#cf796a', x, y - 2)
  }
  glow(338, 72, 11, '#ff772946')
}

function sails({ line, poly, oval, b }, a) {
  for (let i = 0; i < 4; i++) {
    const angle = a + 0.78 + (i * PI) / 2
    const dx = cos(angle),
      dy = sin(angle)
    const p = (r, v) => [round(343 + r * dx - v * dy), round(40 + r * dy + v * dx)]
    poly('#281c36', ...p(7, -1), ...p(28, -1), ...p(28, 6), ...p(9, 5))
    poly('#e6a877', ...p(8, 1), ...p(27, 1), ...p(27, 5), ...p(10, 4))
    for (let u = 10; u < 28; u += 4) line('#915662', ...p(u, 0), ...p(u, 5))
    line('#302038', ...p(0, -1), ...p(29, -1))
    line('#302038', ...p(0, 0), ...p(29, 0))
    line('#ffcd85', ...p(10, 1), ...p(27, 1))
    line('#372139', ...p(9, 5), ...p(28, 6), ...p(28, -1))
  }
  oval('#221930', 343, 40, 3, 3)
  b('#d87b4a', 342, 39, 3, 3)
  b('#ffe993', 342, 39, 2)
}

// Sprays of leaves wrap around the tops of rough, layered silhouettes.
const leafShades = [
  ['#236071', '#2a7880', '#499080', '#77ad88'],
  ['#133649', '#155355', '#26716a', '#508f70'],
  ['#0a1d30', '#0e353f', '#175253', '#387465'],
  ['#080f22', '#0c2031', '#113e43', '#266151'],
]
function crown({ roll, b, oval }, x, y, width, height, level) {
  const pal = leafShades[level]
  for (let i = 0; i < width * 0.7; i++) {
    const u = roll(2 * width) - width
    const v = round((roll(height * 2) - height) * Math.sqrt(1 - (u / width) ** 2))
    const px = x + u,
      py = y + v
    const w = 4 + roll(10),
      h = 2 + roll(5)
    oval(pal[0], px, py, w, h)
    oval(pal[1], px + 1, py - 2, w - 1, h - 1)
    for (let j = 0; j < 7; j++) {
      const dx = roll(w * 2) - w
      const dy = floor(abs(dx) / 3) - h + roll(3)
      b(pal[roll(5) ? 2 : 3], px + dx, py + dy - 1, 1 + roll(4))
      b(pal[2], px + dx - 1, py + dy, 2)
    }
  }
}
function tree({ b, roll, line }, x, width, bend, phase, level) {
  const [dark, mid, light, rim] = [
    ['#276074', '#286878', '#347e81', '#499389'],
    ['#163b50', '#194658', '#225861', '#317271'],
    ['#101f35', '#182e40', '#204252', '#37615d'],
    ['#090f21', '#0c1b2d', '#152a37', '#224451'],
  ][level]
  const at = (y) => x + round(sin(y / 35 + phase) * bend + sin(y / 13 + phase) * bend * 0.16)
  const radius = (y) => round(width * (1 + 0.13 * sin(phase + y / 23) + Math.max(0, (y - 165) / 83)))
  const lit = x > 251 ? -1 : 1
  for (let y = 0; y < H; y++) {
    const px = at(y),
      r = radius(y)
    b(dark, px - r, y, 2 * r + 1)
    b(mid, px - round(r * (lit > 0 ? 0.47 : 0.9)), y, round(r * 1.35))
    b(light, px + (lit > 0 ? round(r * 0.6) : -r), y, round(r * 0.4))
    if (sin(y / 16) + cos(y / 11) > -0.4) b(rim, px + r * lit, y)
  }
  for (let i = 0; i < width * 5; i++) {
    const f = (roll(170) - 85) / 100
    const y = roll(H),
      h = 4 + roll(40),
      dir = roll(2) ? -1 : 1
    const col = roll(3) ? dark : light
    for (let j = 0; j < h; j++) {
      b(
        col,
        at(y + j) + radius(y + j) * f + dir * sin((j * PI) / h) * 3,
        y + j,
        1 + (j > h / 4 && j < h / 2 ? 1 : 0)
      )
    }
  }
  for (let i = 0; i < 4; i++) {
    const y = 25 + roll(102)
    const dir = i % 2 ? -1 : 1
    for (let j = 0; j < 49; j++) {
      const h = 1 + round(width * 0.7 * (1 - j / 49))
      const py = y - round(j * 0.81 + 5 * sin(j / 9))
      b(dark, at(y) + dir * j, py, 1, h)
      if (j < 29) b(mid, at(y) + dir * j, py, 1, 1 + floor(h * 0.3))
    }
    line(mid, at(y) + dir * 20, y - 20, at(y) + dir * 34, y - 38, at(y) + dir * 35, y - 50)
  }
}

function grove(p) {
  const { b, line, poly, ramp, glow, oval, roll } = p
  b(ramp(H, '#59afa5', '#377d86', '#285573', '#2a4d6c', '#192e48'), 0, 0, W, H)
  for (let i = 0; i < 15; i++) tree(p, roll(W), 1 + roll(5), 3 + roll(11), i, 0)
  for (let i = 0; i < 25; i++) crown(p, roll(W), roll(59), 20, 11, 0)
  for (const x of [24, 80, 157, 186, 236, 312, 425]) tree(p, x, 6 + roll(7), 12, x, 1)
  for (const [x, y, w] of [
    [7, 32, 77],
    [94, 46, 48],
    [162, 18, 61],
    [214, 2, 42],
    [288, -3, 24],
    [344, 23, 43],
    [420, 14, 61],
    [411, 82, 40],
    [40, 99, 75],
  ])
    crown(p, x, y, w, 18, 1)

  glow(260, 24, 124, '#a6ffca7a')
  glow(330, 62, 91, '#5fdbc753')
  for (const [x, w] of [
    [100, 10],
    [143, 21],
    [239, 8],
    [265, 37],
    [289, 6],
    [314, 11],
    [382, 25],
    [403, 4],
  ]) {
    poly(ramp(160, '#eaffbe39', '#99ffde24', '#94e3df00'), x, 0, x + w, 0, x + w - 89, 171, x - 121, 171)
  }
  b(ramp(H, '#46babc00', '#3fbdba05', '#36699069', '#3a719089', '#31648444'), 0, 0, W, H)

  // A little cascade beyond the island feeds the pools seen through the roots.
  for (let x = 0; x < W; x++) {
    const y = round(148 + 9 * sin(x / 30) + 3 * cos(x / 11))
    b('#153749', x, y, 1, H - y)
    b('#2b6868', x, y, 1, 3 + round(2 * sin(x / 6)) + roll(3))
    b('#0d253d', x, y + 8 + round(5 * cos(x / 8)) + roll(4), 1, H - y)
  }
  for (const [x, y, w] of [
    [125, 143, 20],
    [146, 143, 5],
    [295, 142, 17],
    [316, 143, 8],
  ]) {
    for (let i = 0; i < w; i++)
      b(['#306779', '#32677f', '#3e7e89', '#50a299'][roll(4)], x + i, y + roll(3), 1, 75)
    glow(x, y + 60, 29, '#6fe8c07b')
  }
  for (let x = 0; x < W; x++) {
    const y = 202 + round(4 * sin(x / 26) + 2 * cos(x / 7))
    b('#183e55', x, y, 1, H - y)
    if (roll(4) === 0) b('#468991', x, y, 2)
  }
  for (const x of [131, 300, 320]) {
    for (let i = 0; i < 15; i++) {
      const u = x + roll(22) - 11
      const y = 202 + round(4 * sin(u / 26) + 2 * cos(u / 7))
      oval('#6bb7b070', u, y, 1 + roll(4), 1 + roll(3))
    }
  }
  for (let i = 0; i < 139; i++) {
    const x = roll(W),
      y = 205 + roll(19)
    b(['#286077', '#275268', '#0f3248'][roll(3)], x, y, 3 + roll(14))
  }
  for (let i = 0; i < 13; i++) {
    const x = roll(W)
    if (x < 110 || x > 330 || (x > 160 && x < 253)) crown(p, x, 194 + roll(9), 23, 14, 2)
  }
  for (const [x, y, w] of [
    [2, 212, 110],
    [214, 224, 50],
    [437, 220, 91],
  ])
    crown(p, x, y, w, 13, 3)
  tree(p, 360, 16, 6, 2.6, 2)
  tree(p, 80, 14, 20, 4.7, 2)
  poly('#112736', 349, 83, 333, 58, 309, 53, 290, 37, 276, 19, 287, 45, 302, 58, 327, 71, 348, 108)
  line('#397566', 346, 80, 333, 60, 309, 55, 291, 39, 280, 25)
  poly('#14283b', 370, 96, 376, 65, 391, 51, 398, 21, 408, 18, 405, 46, 396, 61, 382, 71, 373, 108)
  line('#357164', 370, 86, 377, 66, 392, 51, 398, 22)
  for (const [x, y, w, h] of [
    [375, 9, 45, 16],
    [307, 4, 46, 13],
    [206, -3, 57, 18],
    [116, 7, 45, 24],
    [280, 28, 15, 9],
    [403, 44, 19, 15],
    [72, 85, 30, 16],
    [308, 64, 15, 5],
    [376, 82, 15, 8],
  ])
    crown(p, x, y, w, h, 2)
  glow(328, 46, 52, '#e493413d')
  for (let i = 0; i < 39; i++) {
    const x = roll(W),
      y = 63 + roll(76)
    oval('#9ce7be34', x, y, roll(3), 1)
  }
}

const lights = []
function ropeway({ b, line, glow }, x, y, end, other, dip) {
  const at = (u) => round(y + (other - y) * u + dip * 4 * u * (1 - u))
  for (let i = x; i <= end; i++) {
    const py = at((i - x) / (end - x))
    b('#161d30', i, py, 1, 4)
    b('#ac6552', i, py)
    b('#462a36', i, py - 8)
    if ((i - x) % 7 === 0) {
      b('#241d31', i, py - 10, 2, 14)
      b('#a55e46', i, py - 10, 1, 9)
    }
    if ((i - x) % 27 === 9) {
      line('#331f36', i, py - 7, i, py - 12)
      b('#e4753e', i - 1, py - 14, 3, 4)
      b('#ffeb90', i, py - 14, 1, 3)
      glow(i, py - 12, 10, '#fa753069')
      lights.push([i, py - 12])
    }
  }
}

function lodge(p) {
  const { b, line, poly, oval, glow, roll } = p
  const edge = '#151b2c'
  // Let the far bridge disappear into a fork of the next oak.
  poly('#193949', 179, 94, 190, 47, 212, 28, 216, 15, 221, 13, 219, 34, 194, 72)
  line('#387167', 190, 78, 199, 54, 217, 32, 220, 16)
  b('#19243b', 187, 46, 37, 5)
  b('#89513e', 190, 46, 34)
  line('#19243b', 217, 50, 193, 65, 199, 51, 193, 62)
  crown(p, 192, 42, 12, 6, 2)
  crown(p, 212, 18, 17, 7, 2)
  ropeway(p, 218, 48, 317, 61, 14)
  ropeway(p, 355, 60, 438, 42, 14)
  poly(edge, 309, 60, 371, 60, 363, 67, 319, 67)
  b('#764434', 311, 61, 56, 3)
  b('#eda45d', 312, 61, 48)
  line(edge, 316, 66, 333, 76, 345, 94, 322, 66)
  line('#805037', 320, 66, 333, 74, 341, 85)
  b(edge, 316, 39, 38, 22)
  b('#844031', 318, 41, 30, 19)
  b('#452833', 341, 42, 12, 19)
  for (let y = 43; y < 60; y += 3) b('#582b33', 318, y, 34)
  for (const x of [318, 322, 337, 344, 351]) {
    b('#341f2b', x, 40, 2, 20)
    b('#d68239', x, 46, 1, 14)
  }
  for (const x of [325, 339, 347]) {
    b('#24182a', x - 1, 47, 5, 11)
    b('#fb802c', x, 48, 3, 8)
    b('#ffdc62', x, 49, 2, 6)
    b('#7d3a33', x, 51, 3)
    glow(x, 51, 9, '#ff933c88')
  }
  // Long swept roof, bark shingles and a round, leaded dormer window.
  b(edge, 348, 21, 5, 13)
  b('#a55442', 349, 21, 2, 9)
  b(edge, 347, 19, 7, 3)
  b('#cf8552', 347, 19, 6)
  poly(edge, 307, 46, 318, 36, 331, 16, 343, 24, 353, 35, 364, 41, 356, 46, 342, 47, 329, 39, 319, 46)
  poly('#8f483b', 308, 45, 318, 36, 331, 17, 345, 27, 351, 36, 361, 41, 343, 44, 330, 36, 319, 43)
  poly('#522a33', 331, 19, 345, 28, 352, 37, 360, 41, 343, 44, 332, 34)
  for (let y = 25; y < 44; y += 3) {
    const w = floor((y - 21) * 0.8)
    for (let j = 0; j < w; j += 3) b(roll(3) ? '#9f4840' : '#e47c44', 333 + j, y + floor(j * 0.24), 2)
  }
  line('#ffaf54', 309, 44, 318, 36, 331, 17, 344, 26, 352, 36, 360, 40)
  line('#ffc260', 312, 45, 324, 39, 330, 29, 339, 41, 345, 44, 359, 42)
  poly(edge, 318, 43, 331, 26, 343, 44, 340, 59, 321, 59)
  poly('#7c372e', 319, 43, 331, 29, 341, 44, 339, 59, 323, 59)
  oval(edge, 331, 43, 7, 7)
  oval('#cf652b', 331, 43, 6, 6)
  oval('#ffbf46', 331, 43, 5, 5)
  oval('#ffe582', 331, 43, 4, 4)
  b('#783127', 331, 38, 1, 11)
  b('#783127', 326, 43, 11)
  glow(331, 43, 19, '#ff7d2da3')
  b(edge, 330, 12, 2, 7)
  b('#ffc95e', 330, 12, 2, 2)
  for (let i = 310; i < 366; i += 6) b(edge, i, 55, 2, 6)
  b(edge, 309, 54, 57, 2)
  b('#e4843d', 310, 54, 55)
  for (const [x, y] of [
    [314, 49],
    [359, 48],
    [331, 43],
    [346, 52],
  ]) {
    if (x === 314 || x === 359) {
      b(edge, x - 2, y - 4, 5, 9)
      b('#fb762e', x - 1, y - 2, 3, 5)
      b('#ffe986', x, y - 1, 1, 3)
      glow(x, y, 9, '#ff8a2c94')
    }
    lights.push([x, y])
  }
}

function ravine(p) {
  const { b, line, poly, oval, roll, glow } = p
  for (const [x, w, phase] of [
    [22, 22, 2.4],
    [441, 21, 3.7],
  ])
    tree(p, x, w, 12, phase, 3)
  poly('#0c1928', 21, 136, 50, 96, 61, 60, 96, 49, 140, 18, 86, 42, 56, 48, 45, 69, 38, 91)
  line('#28524d', 27, 106, 46, 83, 56, 52, 77, 46, 106, 36)
  poly('#0b1829', 434, 116, 414, 82, 383, 60, 382, 46, 392, 56, 416, 69, 433, 74)
  line('#255348', 429, 74, 409, 69, 385, 51)
  for (const [x, y, w, h] of [
    [21, 24, 78, 36],
    [104, 5, 63, 21],
    [178, -6, 46, 17],
    [385, -6, 84, 17],
    [441, 24, 43, 24],
    [419, 80, 32, 12],
    [30, 89, 31, 14],
    [51, 157, 27, 9],
    [415, 156, 29, 11],
    [24, 197, 46, 14],
    [432, 205, 65, 18],
  ]) {
    for (let i = 0; i < w / 7; i++) {
      const u = x + roll(w * 2) - w,
        len = 7 + roll(35)
      for (let j = 0; j < len; j++) {
        const px = u + round(sin(j / 8) * 2)
        b('#0a1c2c', px, y + j)
        if (roll(5) === 1) b('#24614d', px - roll(3), y + j, 3, 2)
      }
    }
    crown(p, x, y, w, h, 3)
  }
  for (const [x, y] of [
    [28, 161],
    [34, 164],
    [401, 164],
    [407, 166],
    [38, 193],
    [43, 194],
    [402, 192],
    [46, 93],
  ]) {
    b('#74c5aa', x, y - 3, 1, 5)
    oval('#268785', x, y - 4, 3, 1)
    b('#adffd1', x - 1, y - 5, 3)
    glow(x, y - 4, 8, '#54efc542')
  }
}

function animateFields(p, a) {
  const { b, glow, line } = p
  sails(p, a)
  for (const [x, y] of [
    [61, 11],
    [116, 20],
    [218, 11],
    [242, 27],
    [379, 19],
    [397, 9],
  ]) {
    if (sin(a * 3 + x) > 0) {
      b('#829bcc', x - 1, y, 3)
      b('#829bcc', x, y - 1, 1, 3)
    }
    b('#fffada', x, y)
  }
  const drift = (a * 0.5) / PI
  if (drift > 0.2 && drift < 0.29) {
    const t = (drift - 0.2) / 0.09
    for (let i = 0; i < 22; i++) {
      const x = round(200 - 74 * t + i)
      if (x <= 200 && x > 126)
        b(i < 2 ? '#fff7bd' : i < 9 ? '#ffd5b4' : '#a797b6', x, round(7 + (200 - x) * 0.34))
    }
  }
  for (let i = 0; i < 6; i++) {
    const u = a * 1.0 + i * 0.24,
      x = 242 + round(44 * cos(u)),
      y = 44 + round(6 * sin(u) + 4 * sin(i * 4))
    const f = round(1.2 * sin(a * 16 + i))
    line('#463052', x - 2, y - f, x, y + 1, x + 2, y - f)
  }
  for (let i = 0; i < 7; i++) {
    const q = (drift * 2 + i / 7) % 1
    const x = 364 + round(q * 17 + sin(q * 8) * 1.6)
    const y = round(49 - 24 * q)
    b(q < 0.7 ? '#d2969a8c' : '#d2969a40', x, y, round(2 + q * 4), 2)
  }
  for (const [x, y] of [
    [338, 72],
    [365, 69],
    [340, 54],
  ])
    glow(x, y, 9 + round(sin(a * 4 + x)), '#ff892c50')
  for (let i = 0; i < 8; i++)
    b('#c2b0c2', 184 + round(30 * sin((200 + i * 3) / 8) + 10 + cos(a + i) * 8), 200 + i * 3, 4)
}
function animateForest({ b, glow }, a) {
  for (const [x, y] of lights) {
    if (x < 385) glow(x, y, 9 + round(sin(a * 3 + x) * 2), '#ff8e2c7d')
  }
  for (const x of [127, 132, 139, 143, 296, 302, 308]) {
    const y = 150 + floor((((a * 4) / (PI * 2) + x * 0.131) % 1) * 46)
    b('#8dd7cd78', x, y, 1, 4)
  }
  for (let i = 0; i < 47; i++) {
    const x = round(((i * 199 + 17) % W) + 8 * sin(a + 4 * i) + 4 * cos(a * 3 + i))
    const y = round(14 + ((i * 71) % 197) + 7 * cos(a * 2 + i) + 4 * sin(a + i))
    const twinkle = sin(i * 23 + a * 3)
    if (twinkle < -0.35) continue
    glow(x, y, 4 + round(twinkle * 3), '#b0ff7477')
    b(twinkle > 0.4 ? '#fff89d' : '#9dc979', x, y, twinkle > 0.92 ? 2 : 1)
  }
  for (let i = 0; i < 14; i++) {
    const x = 129 + round((i % 2) * 174 + sin(i * 15) * 11 + cos(a + i) * 6)
    const y = 206 + ((i * 7) % 17)
    b('#4c939a', x, y, 4 + round(sin(a * 2 + i) * 3))
  }
}

export function drawValley(c, zone, t) {
  if (!cached[zone]) {
    const surface = document.createElement('canvas')
    surface.width = W
    surface.height = H
    const paint = brushes(surface.getContext('2d'), 152)
    if (zone === 0) {
      dusk(paint)
      fields(paint)
      mill(paint)
    } else {
      grove(paint)
      lodge(paint)
      ravine(paint)
    }
    cached[zone] = surface
  }
  c.drawImage(cached[zone], 0, 0)
  const a = 2 * PI * ((t % 9600) / 9600)
  const brush = brushes(c, 114)
  if (zone === 0) animateFields(brush, a)
  else animateForest(brush, a)
}
