// Boss keys: pelvis, head thrust, lead foot, wrist, angle above leftward
// horizontal, and cloth drag. Both feet are rooted on row 54, even on hit.
const steps = {
  idle: [
    [48, 40, 0, 37, 29, 38, 58, 0],
    [48, 40, 0, 37, 29, 37, 60, 1],
    [48, 39, 0, 37, 29, 36, 61, 2],
    [49, 39, 0, 37, 30, 36, 63, 2],
    [49, 39, 1, 37, 30, 37, 62, 1],
    [49, 40, 1, 37, 30, 38, 60, 0],
    [48, 41, 1, 37, 29, 39, 57, -1],
    [48, 41, 0, 37, 28, 39, 56, -1],
  ],
  slash: [
    [49, 40, 1, 37, 33, 36, 70, 1],
    [50, 41, 0, 38, 39, 29, 87, 1],
    [51, 41, -1, 39, 54, 23, 133, 3],
    [45, 38, -3, 33, 38, 24, 68, 4],
    [39, 41, -4, 25, 27, 32, 5, 6],
    [38, 43, -4, 24, 28, 37, -19, 5],
    [39, 43, -3, 24, 30, 42, -23, 3],
    [42, 42, -2, 27, 31, 43, -8, 0],
    [45, 41, -1, 32, 30, 42, 22, -2],
    [47, 41, 0, 36, 29, 40, 45, -1],
  ],
  heavy: [
    [49, 41, 1, 37, 30, 42, 43, 0],
    [50, 43, 0, 38, 35, 44, 20, 1],
    [51, 42, 1, 39, 49, 36, 122, 2],
    [52, 40, 1, 39, 58, 26, 129, 3],
    [51, 38, 0, 37, 53, 22, 123, 4],
    [45, 38, -3, 31, 38, 23, 64, 5],
    [38, 42, -4, 23, 27, 37, -6, 7],
    [37, 44, -5, 22, 27, 43, -20, 5],
    [38, 44, -4, 23, 28, 44, -15, 3],
    [41, 43, -3, 25, 30, 44, -11, 1],
    [44, 42, -2, 31, 31, 43, 14, -2],
    [47, 41, -1, 35, 30, 41, 39, -1],
  ],
  hurt: [
    [50, 39, 3, 38, 36, 39, 76, -2],
    [53, 40, 4, 41, 39, 36, 84, -3],
    [52, 43, 2, 41, 35, 42, 47, -1],
    [49, 42, 0, 38, 31, 41, 51, 1],
  ],
}
const ink = {
  k: '#0e0d1c',
  v: '#221b31',
  b: '#41334b',
  a: '#60546a',
  s: '#8d8492',
  l: '#c0b9b8',
  w: '#f1e8cc',
  W: '#fffbd7',
  p: '#45122c',
  m: '#892336',
  r: '#c22932',
  R: '#f54c3b',
  h: '#ff9968',
  d: '#64322b',
  t: '#9d532e',
  o: '#e48235',
  g: '#ffc24c',
  y: '#fff08b',
  j: '#1f3529',
  n: '#416032',
  e: '#749831',
  f: '#b6c939',
  u: '#e9ed7e',
}
const midnight = {
  ...ink,
  v: '#1a142f',
  b: '#34254a',
  a: '#4e4571',
  s: '#74669c',
  l: '#989ac5',
  w: '#cdd8eb',
  d: '#4b2339',
  t: '#9c3048',
  o: '#ff4350',
  g: '#ff8769',
  y: '#ffe398',
  p: '#36143e',
  m: '#681b54',
  r: '#ad285d',
  R: '#ec4066',
  h: '#ff9184',
}
const lich = {
  ...ink,
  v: '#201339',
  b: '#3e2461',
  a: '#693997',
  s: '#9e5bc9',
  l: '#dc96e6',
  p: '#1c1442',
  m: '#372465',
  r: '#65359f',
  R: '#a25ad5',
  h: '#eaabff',
  j: '#102c45',
  n: '#134e74',
  e: '#138dd0',
  f: '#51f6fb',
  u: '#d1ffff',
}
const granite = {
  ...ink,
  v: '#21223c',
  b: '#3c425b',
  a: '#596680',
  s: '#8095a7',
  l: '#aec2c1',
  w: '#e5ebe3',
  p: '#102941',
  m: '#164d64',
  r: '#0e9893',
  R: '#2debc3',
  h: '#b5ffeb',
}
function stroke(p, x, y, X, Y, r, color) {
  for (let i = -r; i <= r; i++) {
    const n = r - Math.floor(Math.abs(i) * 0.6)
    for (let j = -n; j <= n; j++) p.line(x + i, y + j, X + i, Y + j, color)
  }
}
function limb(p, x, y, X, Y, c, r = 3) {
  stroke(p, x, y, X, Y, r + 1, c.k)
  stroke(p, x, y, X, Y, r, c.v)
  stroke(p, x, y - 1, X, Y - 1, r - 1, c.b)
  p.line(x, y - r, X, Y - r, c.s)
  p.line(x - 1, y - r + 1, X - 1, Y - r + 1, c.a)
}
const sole = [
  '....kkkkkkk..',
  '...klsggssak.',
  '..ksllaaabbk.',
  '.kbbttddbbbk.',
  'kwwlaassbbbk.',
  'kssabbbbbvvk.',
  'kvvvvvvvvvvk.',
  'kkkkkkkkkkkk.',
]
const knee = ['...kkk..', '.kkllskk', 'kwlsaaak', 'ksabbbvk', 'kobgtbvk', '.kaabvk.', '..kkkk..']
function legs(p, c, x, y, foot) {
  for (const [f, off] of [
    [foot, -5],
    [57 + Math.round((x - 48) * 0.15), 5],
  ]) {
    const k = Math.round((x + off + f) / 2) - 2
    const h = Math.round((y + 52) / 2)
    limb(p, x + off, y, k, h, c, 4)
    limb(p, k, h, f, 50, c, 3)
    p.stamp(f - 7, 47, sole, c)
    p.stamp(k - 4, h - 4, knee, c)
  }
}

const tunic = [
  '....kkkkkkkkkkkk.....',
  '..kksllsssssaabbkk...',
  '.klgaaaabbbbbsllabk..',
  'ksagbbaskaabbkssabvk.',
  'kbbtgkslsgkkaabbvvvk.',
  'kaaabgtgtygbbvvvbbvk.',
  'ksssaagggyotbbvvgovk.',
  '.kaabbttogtbbvggbbvk.',
  '.kvbbvbbttvvgovvavk..',
  '.kkvkkvvkkkotvvabbk..',
  '.kdttkkdtttoooottbk..',
  '.ktgoootddddtdtkdvk..',
  '.koyyggkkkdttttdtok..',
  '.kggotgkbbkkkkkkbbk..',
  '.kboggbbaasllsabvvk..',
  'ksaaabbbbsaaabbbvvvk.',
  'kabbbvvvvvbbbvvbabbk.',
  'kvvvkkkppkvvvkkvvvvk.',
  '.kkk..kpmkkk...kkkk..',
  '.....kmpmpk..........',
  '....kmrropk..........',
  '....kgogpk...........',
  '.....ktpk............',
  '......kk.............',
]
const plate = [
  '....kkkkkkkkk..',
  '..kkllwwllssakk',
  '.kwwllggoaaabbk',
  'kllsaoyygoabbvk',
  'ksaagotygotbbvk',
  'kbbbdtogotvaaak',
  'kvvvbbdtbaasssk',
  '.ktgggggggotbbk',
  '..kttooottddvk.',
  '...kaabbbvvvk..',
  '....kkkkkkkk...',
]
const glove = [
  '..kkkkkk..',
  '.kssskllk.',
  'klwbkwwslk',
  'ksskslsgsk',
  'kbakssggbk',
  'kaakabaavk',
  '.kbbvvvbk.',
  '..kkkkkk..',
]
function cloak(p, c, x, y, flow, i, ermine = false) {
  const end = x + 21 + Math.round(flow * 0.7)
  const hem = y + 10 - flow
  const sway = [0, 1, 2, 2, 1, 0, -1, -1][i % 8]
  const tip = Math.min(78, end + sway + 2)
  p.poly(
    [
      [x - 6, y - 14],
      [x + 8, y - 16],
      [x + 16, y - 12],
      [tip - 2, hem - 13],
      [tip, hem - 3],
      [tip, hem],
      [tip - 5, hem - 2],
      [tip - 10, hem],
      [tip - 17, hem - 3],
      [x - 4, y + 7],
    ],
    c.k
  )
  p.poly(
    [
      [x, y - 13],
      [x + 9, y - 14],
      [x + 15, y - 10],
      [tip - 3, hem - 12],
      [tip - 1, hem - 2],
      [tip - 6, hem - 4],
      [tip - 10, hem - 2],
      [tip - 17, hem - 5],
      [x, y + 4],
    ],
    c.p
  )
  p.poly(
    [
      [x + 3, y - 14],
      [x + 10, y - 13],
      [x + 15, y - 10],
      [tip - 3, hem - 12],
      [tip - 2, hem - 5],
      [tip - 6, hem - 7],
      [tip - 11, hem - 4],
      [tip - 15, hem - 14],
    ],
    c.m
  )
  p.poly(
    [
      [x + 5, y - 14],
      [x + 11, y - 12],
      [tip - 4, hem - 12],
      [tip - 3, hem - 8],
      [tip - 7, hem - 11],
      [tip - 8, hem - 14],
    ],
    c.r
  )
  p.line(x + 9, y - 13, tip - 4, hem - 12, c.R)
  p.line(x + 8, y - 8, tip - 10, hem - 5, c.r)
  p.line(x + 11, y - 7, tip - 6, hem - 6, c.p)
  if (ermine) {
    p.poly(
      [
        [tip - 15, hem - 6],
        [tip - 11, hem - 5],
        [tip - 6, hem - 7],
        [tip - 2, hem - 5],
        [tip - 1, hem - 2],
        [tip - 6, hem - 4],
        [tip - 10, hem - 2],
        [tip - 15, hem - 4],
      ],
      c.l
    )
    p.line(tip - 14, hem - 6, tip - 10, hem - 5, c.w)
    p.line(tip - 6, hem - 7, tip - 2, hem - 5, c.W)
    for (const j of [3, 7, 12]) p.dot(tip - j, hem - (j === 7 ? 5 : 4), c.k)
  }
}
const royal = [
  '..........k...............',
  '.........kyk......k.......',
  '...k.....kygk....kyk......',
  '..kyk...kyggok..kygk...k..',
  '..kygk.kygtgookkygok..kyk.',
  '..kggokygotrgggyggokkygok.',
  '..koggygokrRrktggooggoogk.',
  '...ktgyggkrrokggooogotdk..',
  '...ktyyygggogggyyygootdk..',
  '...kggggooooottoottdddk...',
  '...kttdddddddddddddddnk...',
  '..knnneeennnnnneeennnjk...',
]
const king = [
  '.....kkkkkkkkkkkkkk.............',
  '...kkfeeeeffeeeeeeenkk......kkkk',
  '..kffeeeeeefffeeeeeenkkkkkkkffnk',
  '.knfffffneeefuuufffeeeneeeffeejk',
  '.kjnneeefeeeeennnnnnneeennnddjkk',
  '.kkjjnnnnnjjjjjjjjnnnnendttdjk..',
  '.kgokjnnjkkkkomgWkknnneenddjk...',
  '.kyokkkjnnkyygggkkneeeennjjk....',
  '.kkkjnnejeekkkkkneffffennjk.....',
  'kkjefuuufffenneeefeeeenjjk......',
  'kfffeffffeenjjeeeennnnnjkgk.....',
  'kfffnnnnnnkjjnnnnjjjjnjkkok.....',
  '.kjjjjjjjjkkwwkjjkjjjjkgk.kgk...',
  '..kWkkkpppkWwkkkjjjnnjkkgkgk....',
  '..kwkrrmrkWwkneeeenjnjk.kkk.....',
  '..kwnjjjjwlkfufeeennjk..........',
  '..kfffeefffffeennnnjk...........',
  '...kffeeffeeennnnjjk............',
  '....knnneennnnjjjkk.............',
  '.....kkjjjjjjjkkk...............',
  '.......kkkkkkk..................',
]
const fur = [
  '....kkkk...kkkk..',
  '...kwWlwkkkwWwwkk',
  '..kWwWwWlwWkwWwlk',
  '.kwllslwWwllwwslk',
  'klwsklllwllkdllk.',
  'klskgoooksslllk..',
  '.kkgoyyogkklkk...',
  '..ktggogtkvkk....',
  '...kooogkvvk.....',
  '....ktdkvkk......',
  '.....kkkk........',
]
function arm(p, c, x, y, X, Y, near) {
  const ex = Math.round((x + X) / 2) + (near ? 4 : 1)
  const ey = Math.round((y + Y) / 2) + (near ? 7 : 3)
  limb(p, x, y, ex, ey, c, 3)
  limb(p, ex, ey, X, Y, c, 3)
  p.stamp(ex - 4, ey - 3, knee, c)
}
function tool(p, x, y, angle) {
  const dx = Math.cos((angle * Math.PI) / 180),
    dy = Math.sin((angle * Math.PI) / 180)
  const at = (u, v = 0) => [x - Math.round(dx * u - dy * v), y - Math.round(dy * u + dx * v)]
  return {
    at,
    poly: (color, ...pts) =>
      p.poly(
        pts.map((a) => at(...a)),
        color
      ),
    line: (color, a, b, u, v) => p.line(...at(a, b), ...at(u, v), color),
    pixel: (color, u, v) => p.dot(...at(u, v), color),
  }
}
function cleaver(p, x, y, a) {
  const c = ink,
    { line, poly, pixel } = tool(p, x, y, a)
  for (let j = -2; j <= 2; j++) line(c.k, -6, j, 19, j)
  line(c.d, -5, 1, 17, 1)
  line(c.t, -5, 0, 17, 0)
  line(c.o, -5, -1, 17, -1)
  for (let j = 5; j < 13; j += 3) line(c.g, j, -1, j + 1, 1)
  poly(
    c.k,
    [11, 0],
    [10, -4],
    [8, -8],
    [13, -7],
    [18, -8],
    [22, -5],
    [23, 0],
    [22, 5],
    [19, 9],
    [12, 10],
    [7, 7],
    [11, 6],
    [13, 3]
  )
  poly(
    c.a,
    [12, 0],
    [10, -6],
    [14, -5],
    [18, -7],
    [21, -5],
    [22, 0],
    [21, 5],
    [18, 8],
    [12, 9],
    [10, 8],
    [13, 7],
    [15, 3]
  )
  poly(c.l, [17, -6], [21, -4], [22, 0], [21, 5], [18, 8], [13, 9], [17, 6], [19, 2])
  line(c.W, 21, -4, 21, 4)
  line(c.w, 20, 5, 17, 8)
  line(c.s, 18, -5, 19, 0)
  poly(c.t, [12, 0], [11, -4], [15, -3], [17, -4], [18, 0], [16, 4], [13, 6], [14, 3])
  poly(c.g, [12, 0], [15, -3], [17, 0], [15, 3])
  poly(c.m, [13, 0], [15, -2], [16, 0], [15, 2])
  pixel(c.h, 15, 0)
}
function sweep(p, clip, i, c) {
  if (clip !== 'slash' && clip !== 'heavy') return
  const dt = i - (clip === 'slash' ? 4 : 6)
  if (dt < -1 || dt > 2) return
  const heavy = clip === 'heavy'
  const r = heavy ? 33 : 31
  const a = dt === -1 ? 0.55 : dt === 0 ? -0.18 : dt === 1 ? -0.55 : -0.62
  for (let n = 0; n < 54; n++) {
    const angle = a + 1.68 - n * 0.032
    const x = 37 - Math.cos(angle) * r,
      y = 32 - Math.sin(angle) * (r - 3)
    if (y > 53) continue
    const width = dt === -1 ? 1 : dt === 2 ? 0 : Math.min(heavy ? 5 : 3, Math.floor(n / 9))
    for (let j = 0; j <= width; j++)
      p.dot(
        x + Math.cos(angle) * j,
        y + Math.sin(angle) * j,
        j === 0 ? c.y : j === width ? c.t : j === 1 ? c.g : c.o
      )
  }
}
export function goblinKing(p, clip, i) {
  const c = ink,
    [x, y, thrust, foot, X, Y, a, flow] = steps[clip][i]
  const sx = x + thrust,
    hx = sx - 15,
    hy = y - 24
  const wy = Math.min(Y, 44 - Math.round(Math.max(0, -a) * 0.29))
  const punch = clip === 'heavy' && i >= 5 && i <= 7
  const ox = x + 9 + (punch ? 5 : 0),
    oy = y + 4 + Math.round(flow * 0.4)
  sweep(p, clip, i, c)
  cloak(p, c, x, y, flow, i, true)
  legs(p, c, x, y, foot)
  arm(p, c, x - 7, y - 10, X, wy, false)
  p.stamp(x - 10, y - 13, tunic, c)
  p.stamp(hx, hy, king, c)
  p.stamp(hx - 2, hy - 9, royal, c)
  if (clip === 'hurt' && i < 2) p.line(hx + 9, hy + 7, hx + 15, hy + 6, c.k)
  if (clip === 'idle' && i === 2) p.line(hx + 8, hy - 6, hx + 11, hy - 6, c.W)
  arm(p, c, x + 7, y - 9, ox, oy, true)
  p.stamp(x + 1, y - 12, fur, c)
  p.stamp(ox - 4, oy - 4, glove, { ...c, b: c.j, a: c.n, s: c.e, l: c.f, w: c.u })
  cleaver(p, X, wy, a)
  p.stamp(X - 4, wy - 3, glove, c)
  impact(p, clip, i, c)
}
function impact(p, clip, i, c) {
  if (clip !== 'heavy' || i < 6 || i > 9) return
  const age = i - 6
  for (const [x, y, v] of [
    [3, 48, -1],
    [8, 47, 1],
    [11, 46, 3],
    [17, 47, 2],
    [20, 49, 4],
    [14, 49, -2],
  ]) {
    const x1 = x + age * v,
      y1 = Math.min(54, y - age * (7 - v) + age * age * 2)
    p.line(x1, y1, x1 + Math.round(v / 3), y1 - 2, c.o)
    p.dot(x1, y1 - 2, c.y)
  }
}
const greatHelm = [
  '............................kk',
  '.............kkk..........kkwk',
  '...........kkltk........kkllak',
  '.......kkkkllsokkk...kkllsak..',
  '....kkkllslasgoabkkkkllsakk...',
  '...kllssaaaagygabbkllsaak.....',
  '..kslaaaaabbogtbbkaabbbk......',
  '.kslssaabbbottbbkabvbbbkk.....',
  '.klsssaabbbogtbkvvbbkkllak....',
  'klwwwlllsssotbbbkkkbbaslbk....',
  'kgoyyggllsabbbbbaaabbsaaak....',
  'ktokkkkkkkkktogssaaabbabvk....',
  '.krrRhhyyygoookkkbbbvvbvk.....',
  '..kkkrRRookkvkkokbbbvvvk......',
  '..kllkkkkklsabkggkbvbbvk......',
  '..ksllssaabbvbktokvvbvkk......',
  '...kklkkakakvvkdkkvbbvk.......',
  '...kslkvakaavvkvkvvvkk........',
  '....kskkbkbvvkvkvkkk..........',
  '.....kllbavvvkaakk............',
  '......kbaavvkvkk..............',
  '.......kkkkkkk................',
]
const buckler = [
  '........k.........',
  '......kkgkk.......',
  '....kkggggokk.....',
  '..kkggttbttookk...',
  'kkggtbbbbbvtttok..',
  'kgtsaakotkkbbtok..',
  'kgtlbkgggkkvbtok..',
  'kotalogyggotbtok..',
  'ktasskgggkkatook..',
  '.koabkkgkkbvtok...',
  '.kogbbkokbbvtok...',
  '..kogbkotbvttk....',
  '...kotogotttk.....',
  '....koogoook......',
  '.....ktgotk.......',
  '......ktok........',
  '.......kk.........',
]
function greatSword(p, x, y, a) {
  const c = midnight,
    { poly, line, pixel } = tool(p, x, y, a)
  poly(c.k, [-7, -2], [2, -2], [6, -4], [19, -3], [25, 0], [19, 3], [6, 4], [2, 2], [-7, 2])
  line(c.g, -6, 0, -6, 1)
  line(c.t, -5, -1, 3, -1)
  poly(c.a, [4, -2], [19, -2], [23, 0], [18, 2], [4, 3])
  poly(c.s, [6, 0], [21, 0], [18, 2], [6, 3])
  line(c.w, 5, 3, 18, 2)
  line(c.y, 18, 2, 23, 0)
  line(c.o, 6, 0, 21, 0)
  line(c.g, 6, 0, 15, 0)
  for (const u of [9, 12, 15]) line(c.o, u, 1, u + 1, -1)
  poly(c.k, [7, 0], [5, -4], [7, -8], [3, -6], [2, -2], [2, 2], [3, 6], [7, 8], [5, 4])
  line(c.o, 3, -5, 4, 5)
  line(c.g, 4, -5, 5, -6)
  line(c.y, 4, 5, 5, 6)
  poly(c.t, [2, 0], [5, -3], [8, 0], [5, 3])
  poly(c.o, [3, 0], [5, -2], [7, 0], [5, 2])
  pixel(c.y, 5, 0)
}
export function darkKnight(p, clip, i) {
  const c = midnight,
    [x, y, t, f, X, Y, a, flow] = steps[clip][i]
  const rush = clip === 'slash'
  const x1 = rush ? [31, 37, 45, 35, 26, 26, 27, 29, 31, 30][i] : X
  const y1 = rush ? [38, 38, 37, 36, 35, 35, 36, 38, 39, 39][i] : Y
  const angle = rush ? [37, 18, 7, 5, 0, 0, -3, 13, 32, 48][i] : a
  const sx = x + t,
    guard = x + 1 + Math.round(flow * 0.7),
    gy = y - 4
  if (rush && i >= 3 && i <= 6) {
    const q = i === 3 ? 12 : i === 4 ? 1 : i === 5 ? 4 : 10
    for (const j of [-1, 1]) {
      p.line(q + 5, 35 + j * 5, 32, 35 + j * 3, c.o)
      p.line(q + 2, 35 + j * 4, 18, 35 + j * 3, c.y)
    }
    p.line(q, 35, 30, 35, c.g)
  } else if (!rush) sweep(p, clip, i, c)
  cloak(p, c, x, y, flow, i)
  legs(p, c, x, y, f)
  arm(p, c, x - 7, y - 10, x1, y1, false)
  p.stamp(x - 11, y - 16, tunic, c)
  p.stamp(sx - 13, y - 35, greatHelm, c)
  if (clip === 'hurt' && i <= 1) p.line(sx - 10, y - 23, sx - 1, y - 23, c.W)
  arm(p, c, x + 7, y - 10, guard, gy, true)
  p.stamp(x + 1, y - 16, plate, c)
  p.stamp(guard - 7, gy - 4, buckler, c)
  greatSword(p, x1, y1, angle)
  p.stamp(x1 - 4, y1 - 3, glove, c)
  if (clip === 'idle') {
    p.line(sx - 9 + i, y - 23, sx - 8 + i, y - 23, c.W)
    p.line(guard, gy + 2, guard, gy + 4, c.y)
  }
  impact(p, clip, i, c)
}
// The cairn is built like a bridge: stumpy piers, slab joints and a
// suspended keystone. Its right hook closes horizontally, then pounds down.
const boulder = [
  '.......kkkkkkkkkk......',
  '.....kkfuuuffeellkk....',
  '...kkfnfeeeessslssak...',
  '..kfneefejjkssasllsak..',
  '.klleenjkassklsslaasak.',
  'klsslssaaabbbkaaaaaaabk',
  'kstaabbbaaaaabkbbsaaabk',
  'kaabbvvvbbvbbabbsllaabk',
  'kbbvvmrrkbkvvbbalssaabk',
  'kbvvkhhRRkmrrvbbsaabbvk',
  'kbbkkrrrkkRRhkkvbaabbvk',
  'kvkkvbssaaakkkvvbbabbvk',
  'kalssslssaakbbbvvbbbvk.',
  'kaaaaabbbvkbbbaabvvvk..',
  '.kbkvvvvvvvvbbavvbbvk..',
  'klkWkkvrrvvkWkbvvvbk...',
  'ksklabkkkkklskbbvbvk...',
  'kasssslssssbbbvvbbk....',
  '.kssaaaaabbbbbvvvk.....',
  '..kkabbbvvvbbbvkk......',
  '....kkkkkkkkkkk........',
]
const shard = [
  '.......k....',
  '......kRk...',
  '.....khRk...',
  '....khRrk...',
  '...khRRrmk..',
  '...kRRrrmk..',
  '..kRRrrmmk..',
  '.kRRrrmmmk..',
  '.khRrmmmmk..',
  'krRrmmmmmk..',
  'kRrmmppppk..',
  'kmmmpppppk..',
]
const slab = [
  '.....kkkkkkkkkkk....',
  '...kklwwwllssllakk..',
  '..klllsaassalssabak.',
  '.klssaaabaassabbbvk.',
  'klssabbbbbbbbvvvbvk.',
  'ksabklssakblsakblvk.',
  'kabkssaaaklsabksavk.',
  'kbklsaaabkaaaksaavk.',
  'kbkaaabbvkaabkaabvk.',
  'kakabbvvkvbbkvbbvvk.',
  'kvkbvvkkbbvkvvvvvk..',
  '.kkvkkkrkvkvvvrvk...',
  '..kkrrRRrmmrrRRk....',
  '...khhRrrrrrmmk.....',
  '....kkmmprmmkk......',
  '......kkkkkk........',
]
const moss = [
  '.....kkkkkkkkk....',
  '...kkfuuffefefkk..',
  '.kkfuufeeenefeeekk',
  'kfefeenfffnenenjkk',
  'knnnnjneeejjnjjjkk',
  '.kjjnjeejnjjkknjk.',
  '..kkkjnnjjk...knk.',
  '.....knjk.....kk..',
  '.....knk..........',
  '.....kk...........',
]
const cairn = [
  '........kkkkkkkkkk.........',
  '......kklsassssllskkk......',
  '....kkllsskaslsaaabsskk....',
  '..kkssaabbbkbsaaaabbbabkk..',
  '.ksaaabbbkvvvkkbbbbbbvvvak.',
  'kbbvvkkvvvkkkvvvvbbvvkbbvk.',
  'kvvkklsaaakrrksaaakvvkbbvk.',
  'kkllsaaaakrRRrksaabkkvbvvk.',
  'kssaabbvkrRhhRrkbbbaaakkvk.',
  'kabbvvvkrRhRRhRrkbbbbvkvvk.',
  'kvvkrmrkRhrmmrhRkvrmmrvvkk.',
  '.kkvRrvvrRhrmhRrvrRRrvkkk..',
  '.klsakkkvrRhhRrvkkkssablk..',
  '.kaaabbbkvrRRrvkbbbbbaabk..',
  '..kbbabbbkvrmvkbbaaabbvk...',
  '...kvvvbbvkpkvbvvbbvvvk....',
  '...kkllskvbvvvbkllsaakk....',
  '....kaaskkbbvkkbaaabvk.....',
  '.....kvvvaassaaaabvvk......',
  '......kkabbbbbbbbbkk.......',
  '........kkkkkkkkkk.........',
]
function stoneArm(p, x, y, X, Y) {
  const c = granite
  const ex = Math.round((x + X) / 2),
    ey = Math.round((y + Y) / 2)
  limb(p, x, y, ex, ey, c, 7)
  limb(p, ex, ey, X, Y, c, 6)
  p.stamp(ex - 8, ey - 5, slab, c)
  p.stamp(X - 9, Y - 7, slab, c)
}
export function stoneTroll(p, clip, i) {
  const c = granite,
    [x, y, t, f] = steps[clip][i]
  const idle = clip === 'idle',
    smash = clip === 'heavy'
  const [X, Y] = idle
    ? [29, y + 2 + (i < 4 ? 1 : 0)]
    : smash
      ? [
          [31, 41],
          [32, 45],
          [34, 35],
          [38, 20],
          [43, 12],
          [28, 15],
          [16, 42],
          [15, 46],
          [16, 46],
          [21, 46],
          [25, 44],
          [27, 42],
        ][i]
      : clip === 'slash'
        ? [
            [32, 40],
            [37, 39],
            [41, 33],
            [28, 31],
            [14, 34],
            [13, 35],
            [16, 37],
            [22, 41],
            [25, 44],
            [28, 42],
          ][i]
        : [
            [32, 34],
            [36, 32],
            [34, 42],
            [30, 44],
          ][i]
  const nx = x + 9,
    ny = y - 14
  const sx = x + t - 5,
    sy = y - 31 - (smash && i === 4 ? 2 : 0)
  const surge = smash && i >= 4 && i <= 8
  const ox = x + 12 + (smash && i >= 3 && i <= 5 ? 2 : 0)
  const oy = surge ? [16, 27, 41, 46, 46][i - 4] : Math.min(46, y + 3 + [0, -1, -1, -1, 1, 1, 2, 1][i % 8])
  for (const foot of [f, 56]) {
    const k = Math.round((foot + x) / 2)
    limb(p, k, y, foot, 48, c, 5)
    p.stamp(foot - 8, 47, sole, c)
    p.stamp(foot - 4, 42, knee, c)
  }
  if (smash && i >= 5 && i <= 8) {
    for (const [shift, h] of [
      [0, 0],
      [8, 6],
      [14, 4],
    ]) {
      const z = shift + Math.abs(i - 7)
      p.stamp(z, 43 - h + Math.abs(i - 7) * 2, shard.slice(0, 12 - 2 * Math.abs(i - 7)), c)
    }
  }
  if (clip === 'slash' && i >= 3 && i < 7) {
    const start = i === 4 ? 1 : 6
    p.line(start, 30, 29, 32, c.R)
    p.line(start + 2, 29, 26, 30, c.h)
    p.line(start + 1, 38, 26, 40, c.r)
  }
  p.stamp(x + 10, y - 30, shard, c)
  p.stamp(x + 4, y - 34, shard, c)
  p.stamp(x + 3, y - 25, slab, c)
  p.stamp(x + 1, y - 25, moss, c)
  const high = smash && i >= 3 && i <= 5
  if (!high) stoneArm(p, x - 10, y - 10, X, Y)

  p.stamp(x - 12, y - 17, cairn, c)
  stoneArm(p, nx + 3, ny, ox, oy)
  p.stamp(nx - 5, ny - 6, moss, c)
  p.stamp(sx - 11, sy, boulder, c)
  if (idle) {
    p.dot(sx - 6, sy + 9, c.h)
    p.line(sx - 7, sy + 9, sx - 4, sy + 9, c.h)
    p.dot(sx - 4, sy + 9, c.W)
    p.dot(nx + 6, ny - 10 + (i % 4), c.h)
  }
  if (high) stoneArm(p, x - 10, y - 10, X, Y)
  else p.stamp(X - 9, Y - 7, slab, c)
  if (smash && i >= 6 && i <= 8) {
    for (let j = 0; j < 6; j++) {
      const z = 3 + j * 7,
        h = 40 - (j % 3) * 5 - (i - 6) * 4
      p.rect(z, h, 3, 3, c.k)
      p.rect(z, h, 2, 2, c.s)
      p.dot(z, h, c.h)
    }
  }
}
// The lord draws power into a focus held in the near hand. On heavy,
// a second spectral skull breaks free while the crozier stays planted.
const skull = [
  '..........kkkkkkk........',
  '.......kkkhhRRRRrkk......',
  '.....kkhRRrrrrmmmmmkk....',
  '....khRrrmmpppmmrmmmpk...',
  '...kRrmppkkkkkkmmrrmmpk..',
  '..kRrppkkwwwwllkkmrrmmpk.',
  '.kRmkkwWWWwwwlllbkmrRmmpk',
  'kRmkwwwwwwwwllssbvkrrmmpk',
  'krkWwwllwwllssbbvbkmrmmpk',
  'kpklllblllsbbvkkvvkmRrmpk',
  'kkvkkklvvkkkkkvbvvkmRmpk.',
  '.kfuekakkkfeuekkvvkrrmpk.',
  '.kefvkakkkffekllvvkrmpk..',
  '.kkklsvvkbkkwllbvkmrmpk..',
  '.kwkslkkwWwlsskvvkrmpk...',
  '..ksllwwllaskvvvkmrmpk...',
  '..kwwwlwllsbkvvkrmppk....',
  '..klksklkskvvkkrmppk.....',
  '..kkvkvkvvvvkrRmpkk......',
  '...kwlwwllkkrrmkkoook....',
  '...kkkkkkkmmrkooggok.....',
  '........krmktoogok.......',
  '.........kkgggok.........',
]
const antler = [
  '.....................k....',
  '....................kwk...',
  '..k........k........kgk...',
  '.kyk......kyk......kyok...',
  '.kgok.....kgo...k..kgok...',
  '..kgok....kgok.kykkygk....',
  '...kggk..kyoookogggtok....',
  '...kgookkgooygggttddk.....',
  '...ktoggyggggttdkkkk......',
  '....ktyygottokkk..........',
  '.....kogokkggok...........',
  '......kkktogggok..........',
  '.........ktogok...........',
  '..........kkok............',
  '............k.............',
]
const lantern = [
  '......k.....k...',
  '.....kfk...kfk..',
  '.....kkfkkkfk...',
  '....kflfffefek..',
  '...kfuuuffffek..',
  '...kuffffeffeek.',
  '...kfjjjffjjjek.',
  '...kfjkkefkkjek.',
  '...kfeeejfeeek..',
  '....kkffeffkk...',
  '.....kfkfkfk....',
  '......kkkkk.....',
]
function spirit(p, x, y, i, c) {
  for (let n = 0; n < 4; n++) {
    const h = (i * 2 + n * 4) % 7
    p.line(x + 4 + n * 2, y + 4, x + 4 + n * 2 + h * 0.4, y - h, c.e)
    p.dot(x + 4 + n * 2 + h * 0.4, y - h - 1, c.f)
  }
  p.stamp(x, y, lantern, c)
  p.dot(x + 4 + (i % 3), y + 4, c.u)
}
function staff(p, x, y, c, i, shoot) {
  stroke(p, x, y, x + 1, 52, 1, c.k)
  p.line(x, y, x + 1, 52, c.o)
  p.line(x + 1, y, x + 2, 51, c.t)
  p.line(x + 2, 51, x + 2, 53, c.g)
  p.stamp(
    x - 5,
    y + 1,
    [
      'kkk......kkk',
      'kyok....kogk',
      'kgotkkkkotgk',
      '.kgggggggok.',
      '..kttoootk..',
      '...koggok...',
      '....kgtk....',
      '.....kk.....',
    ],
    c
  )
  if (!shoot) spirit(p, x - 8, y - 8, i, c)
  else p.line(x - 2, y + 3, x + 2, y + 3, c.f)
}
export function deathLord(p, clip, i) {
  const c = lich,
    [x, y, t, f, , , , flow] = steps[clip][i]
  const heavy = clip === 'heavy'
  const shoot = heavy && i >= 5 && i <= 9
  const focus = heavy && i >= 1 && i <= 4
  const sx = x + t - 14,
    sy = y - 33
  const staffX = shoot
    ? x - 15
    : clip === 'slash'
      ? [28, 31, 34, 23, 11, 11, 17, 22, 26, 28][i]
      : Math.max(21, x - 20)
  const staffY = shoot
    ? y - 11
    : clip === 'slash'
      ? [23, 23, 21, 19, 25, 27, 30, 28, 25, 24][i]
      : focus
        ? 18
        : y - 16
  const handX = shoot ? [39, 25, 23, 24, 30][i - 5] : focus ? x + 13 : x + 16
  const handY = shoot ? y - 5 : focus ? y - 3 - i * 2 : y + 1
  cloak(p, c, x, y, flow, i)
  legs(p, c, x, y, f)
  for (let j = 0; j < 4; j++) {
    const left = x - 10 + j * 5
    const skew = Math.round(Math.sin(i * 0.82 + j) * 2 + flow * 0.5)
    const bottom = 54 - (j % 2) * 3
    p.poly(
      [
        [left, y - 4],
        [left + 6, y - 4],
        [left + 5 + skew, bottom - 4],
        [left + skew, bottom],
        [left + skew, bottom - 4],
      ],
      c.k
    )
    p.poly(
      [
        [left + 1, y - 3],
        [left + 5, y - 2],
        [left + 4 + skew, bottom - 5],
        [left + 1 + skew, bottom - 2],
      ],
      j % 2 ? c.m : c.r
    )
    p.line(left + 1, y - 2, left + 1 + skew, bottom - 4, c.R)
  }
  arm(p, c, x - 6, y - 10, staffX, y - 2, false)
  p.stamp(x - 9, y - 16, tunic, c)
  p.stamp(sx, sy, skull, c)
  p.stamp(sx - 1, sy - 5, antler, c)
  if (clip === 'idle' && i === 3) p.line(sx + 10, sy + 11, sx + 13, sy + 11, c.W)
  staff(p, staffX, staffY, c, i, shoot)
  p.stamp(staffX - 5, y - 6, glove, c)
  arm(p, c, x + 6, y - 8, handX, handY, true)
  p.stamp(x + 1, y - 14, plate, c)
  p.stamp(handX - 4, handY - 4, glove, c)
  if (shoot) {
    const z = [20, 7, 1, 0, 0][i - 5],
      h = [22, 25, 28, 30, 31][i - 5]
    if (i < 9) {
      for (let j = 0; j < 5; j++) p.line(z + 8, h + 4 + j, z + 14 + j * 2, h + j * 2, c.e)
      spirit(p, z, h, i, c)
      p.line(z + 5, h + 3, Math.max(0, z - 4), h + 3, c.u)
      p.line(z + 3, h + 10, z + 15, h + 11, c.f)
    }
  } else {
    const orb = handY - 11
    for (let j = 0; j < 4; j++) {
      const n = (i * 2 + j * 3) % 7
      p.line(handX + j - 2, orb, handX + j + 1, orb - n, c.r)
      p.dot(handX + j + 1, orb - n - 1, c.h)
    }
    p.stamp(
      handX - 4,
      orb - 3,
      [
        '...rrr...',
        '..rRRRr..',
        '.rRhhRRr.',
        'rRhWWWhRr',
        'rRhWwhRRr',
        'rRhhhRRrr',
        '.rRRRrrm.',
        '..rRrrm..',
        '...mmm...',
      ],
      c
    )
  }
  if (clip === 'slash' && i >= 3 && i <= 6) {
    const start = i === 3 ? 9 : i === 4 ? 1 : i === 5 ? 2 : 7
    for (const dy of [0, 1, 4]) p.line(start, 26 + dy, staffX, staffY + dy, dy === 1 ? c.u : c.f)
  }
}
