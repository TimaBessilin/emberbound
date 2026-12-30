// The rock face and the far bank share an elevation map. Only the parts
// reacting to the wind, springs or heat are redrawn on the scene clock.
const { sin, cos, PI, round, floor, abs, min, max } = Math
const ink = '#100f20'
const cache = new Map()
const paint = [
  // fractured rock, ground cover, worn path (shadow through highlight)
  [
    '171729 27253a 40334a 584458 87605e ac7970',
    '222837 394637 65703a 918d38 c6aa44 f5cf62',
    '614143 85584a aa7251 c89262 edb976',
  ],
  [
    '0c1626 152439 233346 354451 45615a 6d8261',
    '09222a 103c36 196049 388659 78ae5a cdda77',
    '382b3e 573d44 75554b 946e54 be915d',
  ],
  [
    '0b1025 151c3b 212c51 344671 506694 7497b5',
    '121936 1e2952 34406a 465b84 6186a6 9fd3db',
    '282245 40385e 544d74 6f6987 9191a0',
  ],
  [
    '221425 392134 573040 874450 b96553 ec9562',
    '422035 6e3341 965045 c17341 de9345 ffdc74',
    '582737 853d43 ab5949 d17d53 f6b872',
  ],
  [
    '0e0919 191325 2b192e 44253a 753341 b84639',
    '1a1024 2c162b 462038 71303e ab3b36 e55a2a',
    '251326 3b1f31 592d3a 723d41 9b5143',
  ],
].map((row) => row.map((p) => p.split(' ').map((v) => '#' + v)))
function tools(c, z) {
  let seed = 3221 + z * 135
  const rand = (n) => floor(((seed = (seed * 16807) % 2147483647) / 2147483647) * n)
  function b(col, x, y, w = 1, h = 1) {
    c.fillStyle = col
    c.fillRect(round(x), round(y), round(w), round(h))
  }
  function line(col, ...v) {
    for (let i = 2; i < v.length; i += 2) {
      const x = v[i - 2],
        y = v[i - 1],
        dx = v[i] - x,
        dy = v[i + 1] - y,
        n = max(abs(dx), abs(dy), 1)
      for (let k = 0; k <= n; k++) b(col, x + (k * dx) / n, y + (k * dy) / n)
    }
  }
  function poly(col, ...v) {
    const ys = v.filter((_, i) => i % 2)
    for (let y = Math.ceil(min(...ys)); y < max(...ys); y++) {
      const xs = []
      for (let i = 0, j = v.length - 2; i < v.length; j = i, i += 2) {
        const a = v[i + 1],
          d = v[j + 1]
        if (y < a !== y < d) xs.push(round(v[i] + ((y - a) * (v[j] - v[i])) / (d - a)))
      }
      xs.sort((a, b) => a - b)
      for (let j = 0; j < xs.length; j += 2) b(col, xs[j], y, xs[j + 1] - xs[j] + 1)
    }
    line(col, ...v, v[0], v[1])
  }
  function halo(x, y, r, col, a) {
    const g = c.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, col + a)
    g.addColorStop(1, col + '00')
    b(g, x - r, y - r, r * 2, r * 2)
  }
  const [rock, green, road] = paint[z]
  return { z, rand, b, line, poly, halo, rock, green, road }
}
const rim = (x) => round(151 - 0.001 * (x - 176) ** 2 + 1.5 * sin(x / 17) + sin(x / 9))
const bank = (x) => round(100 + 0.00044 * (x - 190) ** 2 + 2 * cos(x / 12) + sin(x / 5))
function cliff({ z, rand, b, line, poly, rock: r }) {
  // A second row of splintered, inward leaning rock hangs below the ledge.
  for (let i = 1; i >= 0; i--) {
    for (let x = 5 + i * 11; x < 348 - i * 11; ) {
      const w = min(350 - x, 10 + rand(17)),
        X = x + w,
        m = x + round(0.54 * w) + rand(4) - 2
      const y = rim(m) - 7 + i * 11,
        h = 9 + rand(9) + i * (5 + rand(8))
      const d = round((175 - x) * 0.046),
        Y = min(177, y + h)
      const k = rand(2)
      poly(ink, x - 1, y - 4, X + 1, y - 4, X + d, Y - 5, m + d, Y + 1, x + 2 + d, Y - 2)
      poly(r[1 - i], x, y, X - 1, y - 4, X - 1 + d, Y - 6, m + d, Y, x + 2 + d, Y - 3)
      poly(r[3 - i - k], x, y, m + 3, y - 2, m + d, Y - 2, x + 2 + d, Y - 4)
      poly(r[4 - i - k], x + 1, y, m + 2, y - 1, m - 2, y + 6, x + 2 + d, Y - 6)
      line(r[5 - i - k], x + 1, y + 2, m, y + 1, m - 2, y + 3)
      poly(r[2 - i], m + 4, y + 3, X - 3, y, X - 3 + d, Y - 7, m + 1 + d, Y - 3)
      line(r[2 - i], x + 1 + d, Y - 5, m + d, Y - 2, m + 1 + d, Y - 5)
      for (let a = 0; a < 5; a++)
        b(r[2 - i + rand(2)], x + 2 + rand(w - 3), y + rand(6), 1 + rand(2), 1 + rand(3))
      if (!i) {
        line(r[0], x + 1, y + 2, m - 3, y + 4, m - 4, y + 6, m + 1, y + 8)
      } else {
        line(r[3 - k], x + 3 + d, Y - 6, m - 3 + d, Y - 4, m - 3 + d, Y - 7)
        line(r[1], m - 1 + d, Y - 8, m - 4 + d, Y - 9, m - 3 + d, Y - 12)
        if (w > 16) line(r[3 - k], X - 5 + d, Y - 7, X - 4 + d, Y - 11, X - 7 + d, Y - 12)
      }
      x = X
    }
  }
  for (let x = 5; x <= 349; x++) {
    const y = bank(x),
      Y = rim(x) + rand(3)
    b(ink, x, y - 1, 1, Y - y + 3)
    b(r[1], x, y, 1, Y - y)
    b(r[2], x, Y - 4, 1, rand(5))
    if (z !== 4) b(r[3], x, Y - 2, 1, rand(2))
  }
}

function floorBed(p) {
  const { z, green: g, road: a, rand, b, line } = p
  for (let x = 4; x <= 350; x++) {
    const y = bank(x) - rand(3),
      Y = rim(x) - 3 + rand(3)
    b(g[0], x, y - 1, 1, Y - y + 3 + rand(3))
    for (let j = y; j < Y; j++) {
      const shade = 2 + 0.9 * sin(x / 12 + j * 0.49) + 0.6 * cos(x / 5 - j * 0.32) + 0.3 * sin(x - j / 3)
      b(g[max(0, min(4, floor(shade + 0.6 * rand(2) + (j - y) * 0.028)))], x, j)
    }
    b(g[1], x, Y - 2, 1, 2 + rand(4))
    b(g[2], x, Y - 3, 1, rand(5))
  }
  // Irregular apron of warm pavers extending from the smith's ramp.
  for (let x = 78; x < 335; x++) {
    const y = 121 + 2 * sin(x / 45),
      w = round(min(1, (x - 78) / 48, (335 - x) / 39) * (12 + 2 * cos(x / 21))) + rand(3)
    b(a[1], x, y - w, 1, w * 2)
    b(a[2], x, y - w + 2, 1, 2 * w - 3)
  }
  for (let j = -2; j <= 2; j++) {
    for (let x = 99 + rand(12); x < 323; ) {
      const w = 9 + rand(13),
        y = round(120 + 2 * sin(x / 45) + j * 5) + rand(2),
        h = 4 + rand(2)
      const k = rand(3) ? 3 : 2
      if (y + h < rim(x + w) - 2 && !(j && rand(6) === 0)) {
        b(a[1], x, y + 1, w, h)
        b(a[k], x, y, w, h - 1)
        b(a[k], x + 1, y - 1, w - 3, h)
        b(a[k + 1], x + 1, y - 1, rand(w - 3))
        b(a[k + 1], x, y, 2)
        if (rand(3) === 0) line(a[2], x + w - 4, y + h - 2, x + w - 6, y + h - 3, x + w - 7, y)
        b(a[2], x + w - 3, y + 2, 2)
      }
      x += w + rand(2)
    }
  }
  for (let i = 0; i < 330; i++) {
    const x = 6 + rand(340),
      y = bank(x) + rand(rim(x) - bank(x) - 3)
    if (x > 89 && x < 330 && abs(y - 121) < 10) continue
    const k = 1 + rand(4),
      w = 1 + rand(4)
    b(g[k], x, y, w)
    if (i % 2 === 0) b(g[k - 1], x + 1, y + 1, w - 1)
  }
  // Wheel contact, outriggers and warm reflected forge light.
  for (const [x, y, w] of [
    [17, 122, 44],
    [24, 124, 28],
    [64, 115, 41],
    [119, 111, 50],
  ]) {
    b('#150f23a8', x, y, w, 2)
    b('#150f2366', x + 3, y + 2, w - 6, 1)
  }
}
function stone({ rock: r, rand, b, line, poly }, x, y, w, h) {
  const m = x + floor(0.44 * w),
    X = x + w,
    Y = y - h,
    k = rand(2)
  poly(ink, x - 1, y - 1, x + 1, Y + 2, m - 2, Y - 1, X - 4, Y, X + 1, y - 3, X - 1, y + 1, m, y + 2)
  poly(r[2], x, y - 1, x + 2, Y + 2, m - 2, Y, X - 5, Y + 1, X, y - 3, X - 2, y, m, y + 1)
  poly(r[4 - k], x, y - 1, x + 2, Y + 2, m - 2, Y, m + 1, Y + 2, m - 1, y, m - 3, y + 1)
  poly(r[5], x + 2, Y + 2, m - 2, Y, X - 5, Y + 1, m, Y + 3)
  line(r[3], m + 1, Y + 4, X - 4, Y + 2, X - 2, y - 3)
  line(r[1], x + 1, y, m - 1, y + 1, m + 3, y - 1, X - 2, y)
  b(r[5], x + 1, Y + 4, 2)
}
function tuft({ green: g, line, b, rand }, x, y, h) {
  for (let i = -4; i <= 4; i++) {
    const dx = i * 1.5,
      Y = y - 2 - rand(h),
      k = 1 + rand(3)
    line(g[k], x + i, y, x + dx, Y + 2, x + 2 * i, Y)
    line(g[k + 1], x + dx, Y + 2, x + 2 * i, Y)
    b(g[k], x + i, y, 2)
  }
}
function flower({ b, green: g, rand }, x, y) {
  const Y = y - 4 - rand(6)
  b(g[1], x, Y, 1, y - Y)
  b(g[4], x - 2, Y + 2, 2)
  b(g[3], x + 1, Y + 3, 2)
  b('#ffedbe', x - 1, Y, 3)
  b('#fff6c9', x, Y - 1, 1, 3)
  b('#ed8425', x, Y)
}

function waypost({ b, poly, line }) {
  poly(ink, 328, 110, 331, 55, 335, 51, 339, 55, 336, 112)
  poly('#6a3931', 330, 109, 332, 56, 335, 53, 338, 55, 335, 110)
  line('#efa84b', 330, 108, 333, 56, 335, 54)
  line('#a85f37', 333, 105, 335, 56)
  b(ink, 316, 61, 28, 5)
  b('#944731', 316, 62, 27, 3)
  b('#e48d44', 317, 62, 26)
  line('#874438', 327, 65, 333, 71)
  for (const [y, d] of [
    [71, 1],
    [83, -1],
  ]) {
    const x = d === 1 ? 313 : 346
    poly(ink, x, y + 4, x + 6 * d, y - 2, x + 27 * d, y - 1, x + 28 * d, y + 9, x + 5 * d, y + 10)
    poly('#8e4830', x + 2 * d, y + 4, x + 6 * d, y, x + 26 * d, y, x + 26 * d, y + 7, x + 6 * d, y + 8)
    line('#efaa4e', x + 2 * d, y + 4, x + 6 * d, y, x + 26 * d, y)
    b('#622c2d', 320, y + 6, 18)
    b('#b96a38', 321, y + 2, 14)
    line('#ffdc84', x + 9 * d, y + 2, x + 6 * d, y + 4, x + 9 * d, y + 6)
    b('#ffdc84', min(x + 7 * d, x + 15 * d), y + 4, 9)
    b(ink, 333, y + 3, 2, 2)
    b('#f5a857', 333, y + 3)
  }
  for (const y of [56, 59, 66, 94, 96]) {
    b(ink, 330, y, 9, 2)
    b('#c98346', 331, y, 7)
    b('#fcda78', 331, y, 3)
  }
}
function lantern({ line, b, halo }, a) {
  const x = 318 + round(sin(a * 4) * 1.7 + sin(a * 3)),
    y = 88 - round(abs(x - 318) * 0.35)
  line(ink, 319, 64, x + 1, y - 9)
  line('#ab6830', 318, 65, x, y - 9)
  b(ink, x - 3, y - 7, 7, 13)
  b(ink, x - 4, y - 5, 9, 10)
  b(ink, x - 5, y - 6, 11, 2)
  b('#c67938', x - 3, y - 6, 7)
  b('#a74628', x - 3, y - 4, 7, 8)
  b('#ff971c', x - 2, y - 4, 5, 8)
  b('#fff7ac', x - 1, y - 3, 3, 6)
  b('#df8533', x - 3, y + 4, 7)
  halo(x, y, 15 + round(2 * sin(a * 7)), '#ff970b', '77')
}
function wheat({ b, line }, x, y, h, lean, a) {
  const drift = sin(3 * a - x * 0.11) + 0.4 * sin(6 * a - x * 0.07),
    X = x + lean + round(2 * drift),
    Y = y - h + round(abs(X - x) / 5)
  line('#a56827', x, y, X, Y)
  line('#d59a33', x, y - 1, x + lean - 4, y - h / 2)
  for (let j = 0; j < 6; j++) {
    const u = X - round(((X - x) * j) / h)
    b(j < 3 ? '#ffd361' : '#d48c26', u - (j % 2), Y + j, 2)
    if (j % 2 === 0) b('#fff5a0', u - 1, Y + j)
  }
}
function fields(p) {
  waypost(p)
  for (const r of [
    [311, 111, 14, 9],
    [327, 116, 18, 12],
    [315, 118, 13, 6],
    [58, 135, 19, 10],
    [76, 138, 11, 6],
    [176, 148, 18, 8],
    [198, 145, 10, 6],
    [274, 138, 13, 8],
  ])
    stone(p, ...r)
  for (const [x, y] of [
    [9, 120],
    [45, 131],
    [85, 136],
    [105, 140],
    [162, 146],
    [191, 148],
    [242, 142],
    [306, 130],
    [319, 121],
    [344, 117],
  ]) {
    tuft(p, x, y, 7)
    if (x !== 162 && x !== 191) for (let j = 0; j < 3; j++) flower(p, x + j * 3, y + p.rand(2))
  }
}

function fern({ green: g, line, b }, x, y, r) {
  for (const s of [-1, 1]) {
    for (let i = 0; i < r; i++) {
      const X = x + s * i,
        Y = y - round(r * sin((i / r) * 2.24) * 0.75)
      b(g[2], X, Y, 1, 3)
      b(g[4], X, Y)
      if (i % 2 === 0) {
        line(g[2], X, Y + 1, X + s, Y + 4)
        line(g[3], X, Y, X + 2 * s, Y - 2)
        b(g[5], X + s, Y - 2)
      }
    }
  }
}
function mushroom({ b, line, poly, halo }, x, y, h, r, cool = false) {
  const Y = y - h,
    m = round(r * 0.27),
    k = round(r * 0.6)
  const g = cool ? ['#452859', '#815597', '#bf8dc7', '#fff5d3'] : ['#702037', '#bd3532', '#ef703a', '#ffdfa0']
  poly(ink, x - m - 1, y, x - 1, Y + 4, x + m, Y, x + m + 1, y - 7, x + 2 * m, y)
  poly('#805054', x - m, y, x, Y + 4, x + m, Y + 3, x + m, y - 6, x + 2 * m - 1, y)
  poly('#f8bb73', x - m, y - 1, x, Y + 4, x + m, Y + 3, x + 1, y - 3)
  line('#ffe49c', x - m, y - 1, x, Y + 6)
  for (let i = -r; i <= r; i++) {
    const d = abs(i / r),
      roof = Y - round(k * (1 - d * d)),
      edge = Y + round(m * (1 - d * d))
    b(ink, x + i, roof - 1, 1, edge - roof + 3)
    if (abs(i) === r) continue
    b(i % 3 === 0 ? '#ff9950' : '#ffffaa', x + i, roof, 1, edge - roof + 1)
    b(g[0], x + i, roof, 1, Y - roof + 1)
    b(g[i > r * 0.44 ? 1 : 2], x + i, roof, 1, max(1, Y - roof - 2))
    if (i < 0) b(g[3], x + i, roof, 1, min(2, Y - roof + 1))
    if (i > r * 0.1 && i < r * 0.6) b(g[1], x + i, Y - 3, 1, 2)
  }
  for (const [u, v] of [
    [-0.48, 0.43],
    [-0.14, 0.62],
    [0.33, 0.49],
    [0.57, 0.25],
    [-0.06, 0.19],
  ]) {
    b(g[3], x + round(u * r), Y - round(v * k), max(1, floor(0.19 * r)), max(1, floor(0.14 * r)))
  }
  halo(x, Y + m, max(6, r + 2), '#ff9941', '5e')
}
function woodland(p) {
  const { b, poly, line, green: g } = p
  // Tangled woody roots join the underside to hanging ivy.
  for (const [x, y, d, h] of [
    [20, 125, 1, 36],
    [64, 131, -1, 31],
    [104, 139, 1, 43],
    [169, 146, -1, 33],
    [227, 143, 1, 46],
    [298, 133, -1, 38],
    [338, 120, -1, 39],
  ]) {
    const X = x + d * 9,
      Y = y + h
    for (let j = 0; j < 2; j++) {
      const col = j ? '#67423a' : ink,
        o = j ? 1 : 0
      poly(
        col,
        x - 5 + o,
        y,
        x + 6 - o,
        y,
        x + 2 - o,
        y + 12,
        X + 3 - o,
        Y - 13,
        X - 2 + o,
        Y - 7,
        X - 7,
        Y,
        X - 2,
        Y - 13,
        x - 4 + o,
        y + 16
      )
    }
    line('#a66540', x - 2, y + 4, x - 3, y + 13, X, Y - 14, X - 4, Y - 5)
    line('#312131', x + 2, y + 9, x, y + 14, X + 1, Y - 13, X - 5, Y - 2)
    line('#885740', x, y + 7, x - 9, y + 13, x - 8, y + 17, x - 13, y + 24)
    for (let j = -7; j < 9; j++) {
      b(g[1], x + j, y - 1, 1, p.rand(9))
      b(g[2], x + j, y - 2, 1, p.rand(6))
    }
    fern(p, x, y + 1, 10)
  }
  mushroom(p, 331, 110, 48, 17)
  mushroom(p, 319, 113, 27, 10, true)
  mushroom(p, 343, 114, 21, 9)
  for (const [x, y, r] of [
    [54, 133, 9],
    [84, 139, 13],
    [144, 145, 10],
    [190, 144, 9],
    [213, 145, 8],
    [253, 143, 9],
    [313, 126, 10],
    [340, 119, 9],
  ]) {
    fern(p, x, y, r)
    if (x === 144 || x === 340) continue
    if (x !== 213) mushroom(p, x - 5, y + 1, r + 2, 5, true)
    if (x !== 190 && x !== 313) mushroom(p, x + 2, y + 2, 7, 4)
  }
}
function ivy({ b, line, green: g }, x, y, n, a) {
  let X = x
  for (let i = 0; i < n; i++) {
    const u = x + round(1.6 * sin(i * 0.31) + (4 * sin(a * 2 - i * 0.1 + x) * i) / n)
    line(g[1], X, y + i - 1, u, y + i)
    if (i % 3 === 0) {
      const d = i % 2 ? 1 : -1
      b(g[0], u + d - 1, y + i, 3, 3)
      b(g[2], u + d - 1, y + i, 3, 2)
      b(g[i % 6 ? 4 : 3], u + d, y + i, 2)
      b(g[2], u + d, y + i + 2)
    }
    X = u
  }
}

function crystal({ poly, line, halo }, x, y, h, d, r) {
  const X = x + d,
    Y = y - h,
    k = round(0.26 * h),
    m = x + round(0.74 * d)
  poly(ink, x - r, y, m - r - 1, Y + k, X, Y - 1, m + r + 1, Y + k, x + r, y)
  poly('#194674', x - r + 1, y - 1, m - r, Y + k, X, Y, m + r, Y + k, x + r - 1, y - 1)
  poly('#26acbf', x - r + 1, y - 1, m - r, Y + k, X, Y, m, Y + k + 2, x - 1, y - 1)
  poly('#59f6e1', m - r, Y + k, X, Y, m, Y + k + 2)
  poly('#2789b0', X, Y, m + r, Y + k, m, Y + k + 2)
  line('#bbfff6', x - r + 1, y - 2, m - r, Y + k, X, Y)
  line('#94ffe5', X, Y, m, Y + k + 2, x, y - 2)
  line('#417bb5', m + r - 1, Y + k, x + r - 2, y - 3)
  poly('#395390', x - r + 1, y - 1, x + round(d * 0.3), y - round(0.33 * h), x + r - 1, y - 1)
  halo(X, Y + k, h * 0.55, '#26eaff', '51')
}
function caverns(p) {
  for (const args of [
    [336, 111, 61, 2, 8],
    [332, 113, 40, -10, 6],
    [338, 111, 33, 12, 5],
    [326, 114, 22, -6, 4],
    [339, 113, 18, 3, 5],
    [57, 132, 20, 6, 5],
    [56, 132, 12, -4, 4],
    [185, 143, 9, -6, 4],
    [191, 143, 14, 4, 4],
    [306, 131, 10, 10, 4],
  ])
    crystal(p, ...args)
  for (const r of [
    [319, 114, 11, 7],
    [328, 116, 14, 9],
    [339, 116, 11, 7],
    [65, 135, 14, 9],
    [94, 139, 20, 7],
    [215, 145, 13, 6],
    [270, 141, 11, 7],
  ])
    stone(p, ...r)
  for (const [x, y, w] of [
    [23, 128, 7],
    [129, 145, 17],
    [250, 142, 8],
    [295, 133, 4],
  ]) {
    p.b('#164060', x - 3, y - 5, w + 6, 6)
    p.b('#177c98', x - 1, y - 4, w + 2, 5)
    p.b('#57cecf', x + 2, y - 3, w - 2, 2)
  }
}
function spring({ b, halo }, x, y, w, h, a) {
  for (let j = 0; j < w; j++) {
    const f = ((a / (2 * PI)) * 9 + j * 0.21) % 1,
      k = h - 6 + round(4 * sin(j * 67) + 3 * cos(8 * a + j))
    const shade = ['#1b5883', '#266598', '#229ab1', '#61d8d5'][floor(abs(sin(j * 1.67)) * 3.99)]
    b(shade + 'ce', x + j, y, 1, k - 10)
    b(shade + '80', x + j, y + k - 10, 1, 6)
    b(shade + '46', x + j, y + k - 4, 1, 4)
    for (let n = 0; n < 3; n++) {
      const d = ((f + n) / 3) ** 1.6
      if (d * h < k - 3) b('#bbfff0a0', x + j, y + round(d * h), 1, 1 + round(d * 5))
    }
    b('#87f6e9', x + j, y - 1, 1, 2 + round(sin(a * 11 + j)))
    const u = ((a / PI) * 7 + j * 0.63) % 1
    if (j % 2 === 0) b('#a5fff4bb', x + j + (j < w / 2 ? -1 : 1) * u * 6, y + round(u * u * 12 - u * 8), 1, 2)
    if (j % 3 === 0) b('#79f7f5bb', x + j - 1, y + k - 3 + round(4 * u), 1, 2)
  }
  halo(x + w / 2, y, w + 3, '#2cfbfc', '58')
}
function glint({ b, halo }, x, y, a) {
  const k = round(4 * sin(a))
  if (k < 1) return
  halo(x, y, k + 3, '#55ffee', '7d')
  b('#d0ffef', x - k + 1, y, k * 2 - 1)
  b('#f2ffff', x, y - k, 1, k * 2 + 1)
}

function ruins(p) {
  const { b, line, poly, rock: r, rand } = p
  function block(x, y, w, h) {
    b(ink, x - 1, y - 1, w + 2, h + 2)
    b(r[2], x, y, w, h)
    b(r[3], x, y, w - 5, h)
    b(r[4], x, y, 5, h)
    b(r[5], x, y, 2, h)
    b('#ffce74', x, y, w - 5)
    b(r[3], x + w - 4, y, 3)
    b(r[2], x + 3 + rand(w - 6), y + rand(h), 2)
    b(r[3], x + 2, y + h - 1, 4)
  }
  for (let x = 17; x < 337; x += 10) {
    const y = rim(x) - 8
    if ((x > 85 && x < 142) || (x > 271 && x < 301)) continue
    b('#673342', x, y, 10, 7)
    b('#ce7440', x, y + 1, 10)
    b('#e6a457', x, y + 5, 10)
    line('#efb54c', x, y + 3, x + 2, y + 1, x + 5, y + 3, x + 7, y + 5, x + 9, y + 3)
    b('#6ca194', x + 2, y + 3, 2)
  }
  for (const [x, y] of [
    [42, 132],
    [71, 136],
    [138, 144],
    [194, 144],
    [248, 141],
    [302, 131],
  ]) {
    block(x - 5, y - 3, 15, 6)
    block(x + 11, y - 4, 11, 6)
    stone(p, x - 6, y, 10, 6)
  }
  // Cracked plinth and an off-centre slab, visibly separate from the distant arch.
  for (let i = 0; i < 2; i++) {
    const y = 78 + i * 12,
      x = 327 - i * 2
    block(x, y, 21, 11)
    for (const dx of [3, 8, 13, 18]) {
      b(r[dx === 3 ? 3 : 2], x + dx, y + 1, 2, 10)
      b(dx === 3 ? r[5] : r[4], x + dx + 2, y + 1, 1, 10)
    }
  }
  poly(ink, 328, 76, 329, 63, 334, 63, 336, 60, 341, 60, 345, 53, 350, 52, 349, 76)
  poly(r[3], 329, 75, 330, 64, 335, 64, 337, 61, 342, 61, 346, 54, 349, 53, 348, 75)
  poly(r[2], 345, 55, 349, 53, 348, 75, 344, 75, 342, 62)
  line('#ffe095', 330, 64, 335, 64, 337, 61, 342, 61, 346, 54, 349, 53)
  line(r[1], 341, 61, 338, 66, 340, 68, 337, 71)
  line(r[4], 331, 65, 331, 74)
  line(r[1], 341, 82, 337, 87, 339, 90, 335, 96, 335, 98)
  block(322, 69, 29, 5)
  block(325, 75, 24, 4)
  block(323, 101, 25, 4)
  block(320, 106, 30, 6)
  block(315, 98, 8, 15)
  stone(p, 314, 116, 16, 8)
  stone(p, 335, 116, 13, 7)
  for (const x of [324, 327, 343, 347]) {
    b('#283536', x, 69, 2, 7 + rand(10))
    b('#928137', x, 70, 1, 3 + rand(6))
    b('#b78833', x - 1, 69, 4)
  }
  for (const y of [72, 75]) {
    b(ink, 317, y, 29, 2)
    b('#e39a52', 318, y, 27)
  }
}
function silk({ b }, a) {
  for (let j = 0; j < 34; j++) {
    const s = sin(4 * a - j / 4) + 0.6 * cos(3 * a - j / 7),
      x = 321 + round((s * j) / 10),
      y = 74 + j
    const w = j > 27 ? 34 - j : 7
    b('#4e1125', x - 1, y, w + 2)
    b(s > 0 ? '#cc372a' : '#a42134', x, y, w)
    b('#ef6231', x, y)
    if (w > 4) b('#761929', x + 4, y, 2)
    if (j === 3 || j === 25) b('#ffbd55', x, y, w)
    if (abs(j - 12) < 5) {
      const d = round((4 - abs(j - 12)) * 0.6)
      b('#ffbf60', x + 3 - d, y, d * 2 + 1)
      if (d > 1) b('#b53524', x + 3, y)
    }
  }
}
function abyss(p) {
  const { poly, b, line, rock: r, halo } = p
  for (const [x, y, w, h] of [
    [15, 122, 9, 15],
    [68, 139, 19, 13],
    [138, 145, 14, 8],
    [211, 145, 22, 10],
    [279, 137, 11, 6],
    [319, 116, 15, 16],
    [331, 116, 18, 22],
  ])
    stone(p, x, y, w, h)
  // An iron brazier whose two hooked shoulders cradle the coal.
  poly(ink, 324, 108, 331, 89, 324, 80, 321, 64, 329, 77, 344, 77, 352, 61, 350, 81, 343, 89, 351, 110)
  for (const d of [-1, 1]) {
    poly(
      r[3],
      337,
      108,
      337 + d * 12,
      108,
      337 + d * 5,
      88,
      337 + d * 12,
      80,
      337 + d * 14,
      66,
      337 + d * 9,
      79,
      337,
      81
    )
    poly(r[1], 337, 105, 337 + d * 9, 105, 337 + d * 3, 88, 337 + d * 11, 79, 337, 81)
    line('#dd5324', 337, 81, 337 + d * 10, 79, 337 + d * 13, 68)
    line('#933730', 337 + d * 8, 106, 337 + d * 3, 89, 337 + d * 10, 81)
  }
  for (const y of [88, 101, 106]) {
    b(ink, 327, y, 21, 4)
    b(r[3], 328, y + 1, 19, 2)
    b('#dd582c', 329, y + 1, 8)
    b('#ff9a31', 332, y + 1, 3)
  }
  poly('#c52e1e', 334, 96, 337, 91, 340, 96, 337, 102)
  b('#ffc435', 337, 94, 1, 5)
  halo(337, 95, 9, '#fd3525', '78')
}
function blaze({ b, halo }, a) {
  for (let j = 0; j < 27; j++) {
    const x = 337 + round(sin(a * 8 - j * 0.31) * j * 0.16)
    const r = max(0, round(8 * (1 - j / 27) ** 1.35 + sin(a * 11 + j * 0.5) + cos(a * 7 - j * 0.22)))
    const y = 79 - j
    if (!r && j > 23) continue
    b('#bc201e', x - r - 1, y, r * 2 + 2)
    if (r) b('#ff5417', x - r, y, r * 2)
    if (r > 1) b('#ffad1e', x - r + 1, y, r + 1)
    if (j < 11) b('#fff49a', x - 1, y, round(4 - j / 4))
  }
  halo(337, 72, 23 + round(sin(a * 8) * 3), '#ff4a0c', '5b')
}
function chain({ b }, x, y, n, a) {
  let prev = x
  for (let i = 0; i < n; i++) {
    const X = x + round(i * 0.73 * sin(2 * a - i * 0.17 + x)),
      Y = y + i * 5
    if (i % 2 === 0) {
      b(ink, X - 3, Y, 7, 8)
      b('#673141', X - 2, Y + 1, 5, 6)
      b('#d25631', X - 2, Y + 1, 1, 5)
      b('#e58942', X - 1, Y + 1, 2)
      b(ink, X - 1, Y + 2, 3, 4)
    }
    if (i > 0) {
      const m = round((X + prev) / 2)
      b(ink, m - 1, Y - 2, 3, 6)
      b('#995047', m, Y - 2, 1, 6)
      b('#f58736', m, Y - 2, 1, 2)
    }
    prev = X
  }
}
function lava({ b, halo }, x, y, w, h, a) {
  const phase = a * (5 + (x % 3)) + x
  const tip = round(h * (0.52 + 0.054 * w) + 2 * sin(phase))
  for (let i = -6; i < tip; i++) {
    const d = max(0, i / tip)
    // Feed an irregular crack, then accelerate into a falling thread.
    const dx = round(sin(0.32 * i + x) * (1 - d) * 1.3 + sin(x) * d * 2)
    const heat = sin(i * 0.38 - phase) + sin(i * 0.53 - phase * 2)
    const r = max(1, round(w * (1 - d) ** 1.6 + 0.6 * heat))
    const k = x + dx,
      Y = y + i
    if (i > tip - 3 && sin(phase - i * 0.35) < -0.25) continue
    b('#761d26', k - r - 1, Y, 2 * r + 3)
    b(heat > 0.7 ? '#f44614' : '#c32817', k - r, Y, 2 * r + 1)
    if (d < 0.89) b(heat > 0.8 ? '#fff054' : '#ff8019', k - round(r * 0.6), Y, r)
    if (i < 2) b('#ffdb3f', k - r, Y, r)
    if (i > 0 && i < 13 && sin(x + i * 0.55) > 0.5) b('#ff7a18', k + r, Y)
  }
  // Bright blobs thin out and break free below the rock.
  for (let j = 0; j < 2; j++) {
    const u = (phase / (2 * PI) + j * 0.55) % 1
    const X = x + round(2 * sin(x)) + j * 2,
      Y = y + tip - 3 + round(u * u * (h - tip))
    b('#9e2318', X - 1, Y, 3, 3)
    b('#ff5c12', X, Y - 1, 1, 3)
    b('#ffac19', X, Y, 1, 1)
  }
  for (let j = 0; j < 4; j++) {
    const v = (phase / (2 * PI) + 0.25 * j) % 1
    b('#ff8128', x + round(cos(j * 28) * v * 8), y + round(v * v * h * 0.86), 1, 2)
  }
  halo(x, y, 15, '#ff540f', '55')
}
function build(zone) {
  const canvas = document.createElement('canvas')
  canvas.width = 356
  canvas.height = 195
  const c = canvas.getContext('2d'),
    p = tools(c, zone)
  cliff(p)
  floorBed(p)
  if (zone < 2) {
    for (let x = 9; x < 349; x += 4 + p.rand(6)) tuft(p, x, rim(x) - 2, 3 + p.rand(6))
    for (let x = 9; x < 349; x += 3 + p.rand(5)) tuft(p, x, bank(x) + 3, 4 + p.rand(7))
  }
  ;[fields, woodland, caverns, ruins, abyss][zone](p)
  c.globalCompositeOperation = 'source-atop'
  p.halo(131, 111, 49, '#ff922a', '5c')
  p.halo(175, 111, 36, '#ff8425', '3d')
  c.globalCompositeOperation = 'source-over'
  return canvas
}
const angle = (t) => (2 * PI * (t % 9600)) / 9600
export function drawCrag(c, zone, t = 0) {
  if (!cache.has(zone)) cache.set(zone, build(zone))
  c.drawImage(cache.get(zone), 0, 0)
  const p = tools(c, zone),
    a = angle(t)
  if (zone === 0) lantern(p, a)
  if (zone === 1) {
    for (const [x, y, h] of [
      [22, 124, 43],
      [63, 132, 23],
      [76, 137, 40],
      [141, 144, 39],
      [164, 146, 19],
      [216, 144, 36],
      [256, 142, 47],
      [265, 140, 30],
      [306, 128, 20],
      [336, 117, 46],
    ])
      ivy(p, x, y, h, a)
    for (let i = 0; i < 15; i++) {
      const f = (a / PI + i * 0.211) % 1
      const x = 330 + round(15 * cos(i * 34) + sin(a * 4 + i) * 3),
        y = 110 - round(f * 50)
      if (f > 0.06 && f < 0.93) p.b(f > 0.33 && f < 0.74 ? '#fffdb2' : '#d09153', x, y, i % 3 ? 1 : 2)
    }
    p.halo(331, 68, round(18 + 4 * sin(a * 3)), '#ffda5e', '54')
  }
  if (zone === 2) {
    for (const s of [
      [23, 128, 7, 53],
      [129, 145, 17, 48],
      [250, 142, 8, 42],
      [295, 133, 4, 36],
    ])
      spring(p, ...s, a)
    for (const [x, y] of [
      [338, 53],
      [324, 80],
      [342, 91],
      [191, 134],
      [60, 118],
    ])
      glint(p, x, y, a * 3 + x)
  }
  if (zone === 3) {
    silk(p, a)
    for (const i of [0, 1, 2]) ivy(p, 330 + i * 8, 69, 10 + i * 5, a)
  }
  if (zone === 4) {
    blaze(p, a)
    for (const s of [
      [44, 131, 2, 32],
      [115, 142, 6, 50],
      [123, 142, 1, 28],
      [244, 141, 1, 26],
      [265, 138, 3, 44],
      [326, 127, 2, 32],
    ])
      lava(p, ...s, a)
    for (const s of [
      [59, 136, 9],
      [173, 148, 7],
      [294, 135, 9],
    ])
      chain(p, ...s, a)
  }
}
export function drawLip(c, zone, t = 0) {
  if (zone !== 0 && zone !== 4) return
  const p = tools(c, zone),
    a = angle(t)
  if (zone === 0) {
    for (const X of [14, 50, 96, 152, 228, 264, 315, 340]) {
      for (let i = -2; i <= 2; i++) {
        const x = X + i * 3,
          y = rim(x) - 2
        wheat(p, x, y, 10 + p.rand(12), i * 2, a)
      }
    }
  } else {
    for (let i = 0; i < 24; i++) {
      const f = (i * 0.27 + a / PI) % 1
      const x = [44, 115, 265, 337][i % 4] + round(6 * cos(i * 17) + 3 * sin(a * 3 + i))
      const y = (i % 4 === 3 ? 69 : rim(x)) - round(f * 27)
      if (f < 0.85) p.b(f > 0.5 ? '#c43629' : '#ffc342', x, y, 1, f < 0.35 ? 2 : 1)
    }
  }
}
