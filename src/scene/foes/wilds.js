// The wilds. Pixel-space poses face the crossing's western end.
// Offset, vertical compression, reach, wing/tail lift, mouth/mandible spread.
const poses = {
  idle: [
    [0, 0, 0, 0, 0],
    [0, -1, 0, 1, 0],
    [0, -1, 1, 3, 1],
    [-1, -2, 1, 4, 1],
    [-1, -2, 0, 3, 0],
    [0, -1, 0, 1, 0],
    [0, 0, 0, -1, 0],
    [0, 0, -1, -2, 0],
  ],
  slash: [
    [1, 1, -1, 2, 0],
    [3, 2, -3, 5, 1],
    [4, 3, -5, 8, 3],
    [-1, -2, 3, 5, 5],
    [-9, 1, 10, -4, 3],
    [-10, 2, 9, -7, 1],
    [-8, 3, 6, -6, 0],
    [-4, 1, 3, -4, 0],
    [-1, -1, 2, -1, 1],
    [0, -1, 1, 1, 0],
  ],
  heavy: [
    [0, 1, 0, -2, 0],
    [2, 2, -2, -3, 0],
    [3, 3, -3, 2, 1],
    [4, 1, -5, 6, 3],
    [4, -2, -4, 10, 5],
    [0, -4, 4, 11, 6],
    [-10, -1, 11, 1, 7],
    [-11, 1, 10, -4, 6],
    [-9, 3, 7, -7, 3],
    [-5, 2, 5, -5, 0],
    [-2, 0, 2, -2, 1],
    [-1, -1, 1, 0, 0],
  ],
  hurt: [
    [5, -2, -4, 3, 5],
    [6, 1, -6, -1, 3],
    [3, 3, -3, -4, 1],
    [1, 2, 0, -3, 0],
  ],
}
const base = {
  k: '#100e20',
  v: '#241832',
  b: '#3b2946',
  n: '#634563',
  m: '#ab7381',
  s: '#ce9f97',
  w: '#ffe7c4',
  W: '#fffcec',
  t: '#843b27',
  o: '#cf662d',
  g: '#ffae37',
  y: '#fff077',
  f: '#f5382e',
  r: '#a81537',
  p: '#5a1537',
  l: '#285345',
  a: '#389651',
  j: '#8dc736',
  h: '#c6f74c',
  u: '#e6ff99',
}
const round = Math.round
const clamp = (x, min, max) => Math.min(max, Math.max(min, x))
function ink(p, C) {
  const line = (c, x, y, X, Y) => p.line(x, y, X, Y, C[c])
  const poly = (c, ...pts) => p.poly(pts, C[c])
  const at = (x, y, stamp) => p.stamp(round(x), round(y), stamp, C)
  const dot = (c, x, y) => p.dot(x, y, C[c])
  function stroke(c, r, x, y, X, Y) {
    for (let dx = -r; dx <= r; dx++) {
      const h = Math.floor(Math.sqrt(r * r * 1.08 - dx * dx))
      for (let dy = -h; dy <= h; dy++) line(c, x + dx, y + dy, X + dx, Y + dy)
    }
  }
  function chain(pts, radii, colors) {
    for (let k = 0; k < colors.length; k++) {
      for (let j = 1; j < pts.length; j++) {
        const [x, y] = pts[j - 1],
          [X, Y] = pts[j]
        if (radii[j - 1] >= k) stroke(colors[k], radii[j - 1] - k, x, y, X, Y)
      }
    }
  }
  return { line, poly, at, dot, stroke, chain }
}
function key(clip, i) {
  const [dx, dy, reach, lift, open] = poses[clip][i]
  const heavy = clip === 'heavy'
  const tick = clip === 'slash' ? i - 4 : heavy ? i - 6 : 99
  const curl = round(3 * Math.sin((i + 2) * 0.81))
  return { dx, dy, reach, lift, open, heavy, tick, curl, hit: clip === 'hurt' && i < 2 }
}
const greenHead = [
  '....................kk.',
  '..................kkgk.',
  '........kkkkkk..kkygk..',
  '......kkhuhhhhkkwgtk...',
  '.....khujjjhhhjagtk.kkk',
  '....khuuhhhjjjjjaakkyok',
  '....kjhjjjjjjaaallggtk.',
  '.kkkkjakkjjhahhaalttk..',
  'kjhhhjaykkaaajjjjak....',
  'khkajjaWgykkjaaalakk...',
  'kaajjaakgokkjaajlaagk..',
  'klaaalllkklaajjlalkk...',
  '.kkkkkkkkkkljjlllk.....',
  '..kwk....kwkaalkk......',
  '...k......kkkkk........',
]
const lower = ['.kkkkkkkkkkk', 'kwgwwyggggok', 'ktowwwyggttk', '.kkttttttkk.', '...kkkkkk...']
const drakeBody = [
  '.......kkkkkkk......',
  '.....kkhuhjjjjkk....',
  '...kkjjhhjjajjjjk...',
  '..kwhhjjaajjjjaajk..',
  '.kwyygjaajjalaaajk..',
  '.kgowygjllajaaajjak.',
  'kwyygggjalajjalalalk',
  'kgttogjhlallaaallalk',
  'kywwggjjalaajjlalllk',
  '.kottgjalajjalalllk.',
  '.kyyygjallallllllk..',
  '..ktoggaalllllllk...',
  '...kkyggttllllkk....',
  '.....kkkkkkkkk......',
]
const talon = ['...kkkkk..', '..khaajlk.', '.kjaalllk.', 'kwakkwwllk', 'kwkkwkkkkk', 'kk.kk.....']
function leg(q, x, y, foot, far = false) {
  const kx = round(0.5 * (x + foot)) - 3,
    ky = round((y + 50) / 2)
  q.chain(
    [
      [x, y],
      [kx, ky],
      [foot, 51],
    ],
    [4, 3],
    far ? 'kvl' : 'klaj'
  )
  if (!far) q.line('h', kx - 2, ky - 1, kx + 1, ky - 3)
  q.at(foot - 5, 49, talon)
}
// Scalloped membranes are pinned to shoulder, elbow, thumb and three fingers.
// Changing elbow height folds the wing on itself rather than scaling a tile.
function membrane(q, x, y, u, v, span, push, far) {
  const root = [x, y],
    elbow = [x + 4, y - 8],
    thumb = [u, v]
  const A = [u + span, v + 4 + push],
    B = [u + span - 4, v + 12 + push],
    D = [u + span - 9, Math.min(53, v + 19 + push)]
  const ab = [u + span - 6, v + 6 + push],
    bd = [u + span - 10, v + 13 + push]
  const outline = [root, elbow, thumb, [u + 1, v - 3], [u + 3, v - 1], A, ab, B, bd, D, [x + 5, y - 2]]
  q.poly('k', ...outline)
  q.poly(
    far ? 'p' : 'r',
    [x + 2, y - 3],
    [u + 1, v + 1],
    [A[0] - 3, A[1] - 2],
    [ab[0] - 1, ab[1]],
    [B[0] - 2, B[1] - 3],
    [bd[0] - 2, bd[1] - 2],
    [D[0] - 2, D[1] - 4]
  )
  if (!far) {
    q.poly('f', [u + 2, v + 2], [ab[0] - 1, ab[1] - 2], [u + 4, v + 4])
    q.poly('f', [u + 1, v + 4], [bd[0] - 1, bd[1] - 2], [u, v + 7])
    q.poly('o', [u + 3, v + 1], [A[0] - 3, A[1] - 2], [u + 5, v + 2])
  }
  for (const [X, Y] of [A, B, D]) q.line(far ? 'v' : 'p', u, v + 1, X - 1, Y - 1)
  q.line(far ? 'l' : 'j', x + 2, y - 2, u, v + 1)
  q.line(far ? 'a' : 'h', x + 4, y - 7, u, v + 1)
  q.line(far ? 'l' : 'a', u + 1, v, u + span - 3, v + 3 + push)
  q.line(far ? 'a' : 'j', u + 1, v - 2, u + 2, v)
}
function breath(q, x, y, tick, wide) {
  const end = [12, 2, 1, 6, 16][tick + 1]
  const size = [2, 6, 6, 4, 2][tick + 1]
  const flip = tick % 2 ? -1 : 1
  const from = tick > 1 ? x - 6 : x
  if (end >= from) return
  const mid = round((end + from) / 2)
  q.poly(
    'r',
    [from, y - 2],
    [mid, y - size],
    [mid + 1, y - 2],
    [end, y + flip],
    [mid - 4, y + size],
    [mid, y + 2],
    [from, y + 2]
  )
  q.poly(
    'o',
    [from, y - 1],
    [mid - 2, y - size + 2],
    [mid, y - 1],
    [end + 1, y + flip],
    [mid, y + size - 2],
    [from, y + 1]
  )
  q.line('y', from, y, mid - 1, y + flip)
  q.line('W', mid - 1, y + flip, from - 2, y + 1)
  if (tick >= 0 && tick <= 1) {
    q.line('W', end + 1, y + flip, mid, y - flip)
    q.line('g', end + 2, y - 2, mid + 4, y - 4)
    q.line('y', end + 4, y + 3, mid + 4, y + 2)
  }
  if (wide) q.line('y', mid + 2, y - 2, mid - 4, y - 3)
  q.line('g', end + 3, y + size - 2, end, y + size)
  q.line('o', end + 6, y - size, end + 3, y - size - 2)
}
export function dragon(p, clip, i) {
  const q = ink(p, base),
    { dx, dy, reach, lift, open, heavy, tick, curl, hit } = key(clip, i)
  const x = 48 + dx,
    y = 41 + dy,
    tip = Math.min(76, x + 24 - round(lift * 0.35)),
    ty = y - 3 + curl - round(lift * 0.48)
  const hx = x - 20 - (heavy ? Math.min(reach, 2) : reach),
    hy = y - 18 - round(lift * 0.51) + (tick >= 0 && tick <= 2 ? 4 : 0)
  q.chain(
    [
      [x + 4, y + 2],
      [x + 14, y + 5],
      [tip - 4, ty + 4],
      [tip, ty],
    ],
    [5, 3, 2],
    'klajh'
  )
  q.poly(
    'k',
    [tip - 5, ty + 2],
    [tip - 4, ty - 5],
    [tip - 1, ty - 2],
    [tip + 2, ty - 5],
    [tip + 1, ty + 1],
    [tip - 3, ty + 3]
  )
  q.line('g', tip - 3, ty - 2, tip - 1, ty + 1)
  q.dot('y', tip, ty)
  leg(q, x - 5, y + 1, 38 + Math.min(dx, 0), true)
  q.at(x - 11, y - 8, drakeBody)
  leg(q, x + 4, y + 1, 55 + round(dx * 0.45))
  const u = x + 6 + round(lift * 0.25),
    v = y - 17 - round(lift * 0.72)
  membrane(q, x + 1, y - 3, u, v, Math.min(15, 78 - u), round(lift * 0.35), false)
  q.chain(
    [
      [x - 6, y - 3],
      [hx + 13, hy + 10],
    ],
    [5],
    'klaj'
  )
  q.at(hx + 2, hy + 11 + open, lower)
  if (open > 0)
    q.poly('p', [hx + 5, hy + 11], [hx + 14, hy + 10], [hx + 12, hy + 13 + open], [hx + 4, hy + 12 + open])
  q.at(hx, hy, greenHead)
  if (hit || (clip === 'idle' && i === 6)) q.line('k', hx + 7, hy + 9, hx + 10, hy + 10)
  const clawX = x - 10 - round(reach * 0.55),
    clawY = y + 3 - round(open * 0.5)
  q.chain(
    [
      [x - 2, y - 2],
      [x - 4, y + 2],
      [clawX, clawY],
    ],
    [3, 2],
    'klaj'
  )
  q.at(clawX - 4, clawY - 1, ['.kkakk', 'kwkjak', 'kkwkk.', '.kk...'])
  if (heavy && tick >= -1 && tick <= 3) breath(q, hx + 5, hy + 12 + round(open / 2), tick, false)
  if (!heavy && tick === 0) {
    q.line('W', hx + 2, hy + 10, hx - 3, hy + 7)
    q.line('y', hx, hy + 17, hx - 3, hy + 20)
  }
}
const night = {
  ...base,
  l: '#263862',
  a: '#147488',
  j: '#1fb4a2',
  h: '#68efc5',
  u: '#dcfff0',
  t: '#4d2269',
  o: '#38fdb3',
  g: '#44dde2',
  y: '#d7fff0',
  p: '#35184e',
  r: '#68299d',
  f: '#bf51fc',
}
const viper = [
  '......................kkk.....',
  '...................kkkwhk.....',
  '................kkkwhhkk......',
  '..............kkwhhjkk...kkkkk',
  '..........kkkkwhhjakk.kkkhhjk.',
  '.........khuhhjjakk.kkhjjaak..',
  '......kkkhhjjjjjakkkhjarrkk...',
  '.....khuhhjjkjhjlaajarfkk.....',
  '....khjjjkkffkhjjjlaark...kk..',
  '..kkhjkkkWoffkaajalllkkkkhjk..',
  '.kjhjjllkggkkaajlllhjjjjaak...',
  'kjkhjalalkkllajlhjjjaarakk....',
  'khjaalllljjjjjjjallarfrk......',
  'kaalllkkaahhjjalalllrrk.......',
  'klkkkwhkkllaalkkaalllk........',
  '.kwk.kwkwkkkklalalllk.........',
  '.kk..kk.kwkk.kklaak...........',
  '.........kk....kkk............',
]
const beak = [
  'k..kk.......kk',
  'kwkwhkkkkkkkhk',
  'kjhhooffrrhajk',
  '.klaaajjjalak.',
  '..kkklllaakk..',
  '.....kkkkk....',
]
const wyvernCore = [
  '..........kkkkk..........',
  '........kkhaajkkk........',
  '.....kkkhhjajjjjakkk.....',
  '...kkhuhhhjjjjaajaaakk...',
  '..khhhjjjjlaajjalajjjak..',
  '.khhjjaajjhlajalaajalajk.',
  '.khjlljjjjaajjalajlllalak',
  'khhallllaaaalljjalaalallk',
  'khjjhjjjaalllalallllalllk',
  'kajjjjjajjlallllvlvllllk.',
  'kallllllaajlllvvllvvllk..',
  '.khhhjjaalllllvvvvlllk...',
  '.kjjaajjlllllllvvlllk....',
  '..kllllaalllvvlllkklk....',
  '...khhjjalllllvkk..k.....',
  '....kkajlaallkk..........',
  '......kkkkkkk............',
]
export function wyvern(p, clip, i) {
  const q = ink(p, night),
    { dx, dy, reach, lift, open, heavy, tick, curl, hit } = key(clip, i)
  const x = 49 + dx,
    y = 36 + dy,
    wing = x + 2 - round(lift * 0.39),
    top = Math.max(4, y - 23 - round(lift * 0.68))
  const sweep = clamp(round(lift * 0.45), -2, 4)
  const hx = x - 27 - (heavy ? Math.min(reach, -4) : reach),
    hy = y - 19 - round(lift * 0.68) + (tick >= 0 && tick <= 2 ? 3 : 0)
  // The near wing rises a beat after the far wing.
  membrane(q, x - 8, y - 4, wing - 17, top + 3 + round(curl * 0.7), 15, sweep, true)
  const tx = clamp(x + 22, 60, 73),
    ty = 37 + curl + round(lift * 0.46)
  const tail = [
    [x + 4, y + 3],
    [tx - 8, 47 + round(curl * 0.7)],
    [tx, 45],
    [tx + 3, ty],
    [tx, ty - 7],
    [tx - 3, ty - 11],
  ]
  q.chain(tail, [5, 4, 3, 3, 2], 'klajh')
  q.line('h', tx + 2, ty + 2, tx, ty - 5)
  q.line('j', tx, ty - 2, tx - 2, ty - 8)
  q.at(tx - 8, ty - 17, ['.kkk....', 'khhhkk..', 'kahjjjk.', '.kakjak.', '..klkjk.', '....klak', '.....kkk'])
  leg(q, x - 2, y + 4, 39 + Math.min(0, dx), true)
  q.at(x - 11, y - 6, wyvernCore)
  leg(q, x + 6, y + 5, 56 + round(dx * 0.43))
  const neck = [
    [x - 6, y + 2],
    [x - 11, y - 2],
    [hx + 17, hy + 12],
  ]
  q.chain(neck, [7, 6], 'kllaj')
  for (let j = 0; j < 3; j++) q.line('h', x - 15 + j, y - 3 + 3 * j, x - 12 + j, y - 1 + 3 * j)
  // Thumb and three long fingers fan out in the anticipation. The web
  // brightens where light shines through the thinnest skin.
  const span = clamp(19 + round(lift * 0.68), 13, 77 - wing)
  const A = [wing, top],
    B = [wing + span, top + 5 + sweep],
    D = [wing + span - 1, top + 13 + sweep]
  const E = [wing + span - 6, top + 21 + sweep],
    F = [wing + 5, top + 25 + sweep]
  const ribs = [B, D, E, F]
  const rim = [
    [wing + span - 7, top + 6 + sweep],
    [wing + span - 9, top + 13 + sweep],
    [wing + 6, top + 17 + sweep],
  ]
  q.poly('k', A, B, rim[0], D, rim[1], E, rim[2], F, [x, y - 2])
  for (let j = 0; j < 3; j++) {
    const [X, Y] = ribs[j],
      [U, V] = ribs[j + 1],
      [J, K] = rim[j]
    q.poly(j === 2 ? 'p' : 'r', [wing + 1, top + 2], [X - 2, Y - 1], [J - 1, K], [U - 2, V - 3])
    if (j < 2) q.poly('f', [wing + 2, top + 2], [X - 3, Y - 1], [J - 2, K - 1])
    q.line('k', wing, top + 1, X, Y)
    q.line(j === 2 ? 'l' : 'a', wing + 1, top + 1, X - 2, Y - 1)
    q.line(j === 0 ? 'h' : 'j', wing + 1, top + 1, round((wing + X) / 2), round((top + Y) / 2) + 1)
    q.dot('u', X - 1, Y - 1)
  }
  q.line('h', wing + 2, top + 1, wing + span - 4, B[1] - 1)
  q.chain(
    [
      [x + 2, y - 3],
      [wing - 1, top + 3],
      [wing + 1, top],
    ],
    [2, 2],
    'kaj'
  )
  q.line('u', x + 2, y - 9, wing - 2, top + 4)
  for (let n = 0; n < 3; n++) {
    const u = x - 13 + n * 2,
      v = y - 4 + n * 3
    q.line('a', u, v, u + 6, v + 3)
    q.line('j', u, v + 1, u + 4, v + 3)
    q.line('h', u, v + 1, u + 2, v + 2)
  }
  q.at(wing - 3, top - 4, ['....kkk', '...khuk', '..kwhk.', '.khjk..', 'kakjk..', 'kljhk..', '.kkk...'])
  if (open)
    q.poly('p', [hx + 2, hy + 13], [hx + 14, hy + 12], [hx + 15, hy + 16 + open], [hx + 6, hy + 16 + open])
  q.at(hx + 2, hy + 13 + open, beak)
  q.at(hx + 16, hy - 1, [
    '.........kkkk',
    '......kkkhajk',
    '..kkkkhhjakk.',
    '.khhhjjjkk...',
    'kjjjjaakkk...',
    'kakkkallhak..',
    'krlprajllk...',
    'krrfpllak....',
    'krffrrlak....',
    'klrrrlajk....',
    'kalllaklk....',
    '.kaallakk....',
    '..kkkllk.....',
    '.....kk......',
  ])
  q.at(hx, hy, viper)
  q.dot('W', hx + 9, hy + 9)
  q.line('o', hx + 10, hy + 9, hx + 12, hy + 8)
  if (hit || (clip === 'idle' && i === 5)) q.line('k', hx + 8, hy + 10, hx + 12, hy + 8)
  if (heavy && tick >= -1 && tick <= 3) breath(q, hx + 6, hy + 15 + round(open / 2), tick, true)
  if (!heavy && tick >= -1 && tick <= 1) {
    const a = hx + 2,
      b = hy + 13
    q.line('h', a, b - 2, a - 5, b - 6)
    q.line('u', a, b + 5, a - 5, b + 7)
  }
  if (heavy && tick < 0) {
    for (let n = 0; n < 3; n++) {
      const a = hx - 3 + ((i + n * 3) % 7),
        b = hy + 13 + ((i * 2 + n * 5) % 11)
      q.dot('u', a, b)
      q.dot('g', a - 1, b)
    }
  }
}
// A kiln imp catches a coal on one palm before pitching it at the knight.
const kiln = {
  ...base,
  a: '#c72f36',
  j: '#f1492a',
  h: '#ff8b44',
  u: '#ffd590',
  l: '#852038',
  v: '#2a1636',
  b: '#422046',
  m: '#98537a',
}
const helm = [
  '....kkkkkkkkk.....',
  '..kkjjhhjjjjjkk...',
  '.kjhjhujjjjaaaak..',
  '.khjjjjjjhjaaaak..',
  'kkajhajjhjaallalk.',
  'kaakkajhjallblalkk',
  'kkfykklalkkfflaaak',
  '.kgWWokkoWWyollak.',
  '.klggokogygllalbk.',
  '.klalkkklllakllk..',
  '..kkwkwwkwkllbk...',
  '...kkwwkwwklbk....',
  '....kljjalbbk.....',
  '.....kkkkkkk......',
]
const chest = [
  '....kkkkkkkk......',
  '..kkjjohhhjjkk....',
  '.kjjljjojjajjjkk..',
  'khjjaljjlajhjjak..',
  'kjjaalllaajjalalk.',
  'kllkkkgkkallllbbk.',
  '.kkkogygokkllbkk..',
  '..klogygollllbk...',
  '..kalkgklallbk....',
  '...kttogggttk.....',
  '...kogyyggokk.....',
  '..klakttkklllk....',
  '..klbklllkllbk....',
  '..kk.klblk.kk.....',
  '.....kk.kk........',
]
const horn = [
  'k........',
  'kwk......',
  'kwwk.....',
  'ksmwk....',
  '.ksmskk..',
  '.knnmskk.',
  '..kbnnnsk',
  '...knbbnk',
  '....kkkk.',
]
const hand = [
  '....kkk...',
  '..kkhhjkk.',
  '.kgjjjjjak',
  'kwkalljaak',
  'kkkajllaak',
  'kwkjjaalk.',
  'k.kkjjlk..',
  '..kwkkk...',
  '..k.......',
]
function rake(q, x, y, hx, hy, r) {
  const elbow = [x - 2 + r, y + 6]
  q.chain([[x, y], elbow, [hx, hy]], [3, 3], 'klaj')
  q.line('h', hx - 1, hy - 2, elbow[0] - 1, elbow[1] - 2)
  q.at(hx - 5, hy - 3, hand)
}
function flame(q, x, y, phase, scale) {
  const h = 4 + (phase % 3) * 2 + scale
  const lean = (phase % 3) - 1
  q.poly(
    'p',
    [x - 5, y],
    [x - 5, y - 6],
    [x - 3, y - 4],
    [x + lean, y - h - 3],
    [x + 2, y - 5],
    [x + 5, y - 8],
    [x + 4, y],
    [x, y + 2]
  )
  q.poly(
    'f',
    [x - 4, y],
    [x - 4, y - 5],
    [x - 2, y - 3],
    [x + lean, y - h - 1],
    [x + 2, y - 3],
    [x + 4, y - 5],
    [x + 3, y],
    [x, y + 2]
  )
  q.poly('g', [x - 3, y], [x, y - h + 1], [x + 2, y - 1], [x, y + 2])
  q.line('W', x - 1, y, x, y - 2)
  q.dot('g', x - 4 + (phase % 6), y - h - 4)
}
export function demon(p, clip, i) {
  const q = ink(p, kiln),
    { dx, dy, reach, lift, open, heavy, tick, curl, hit } = key(clip, i)
  const x = 48 + dx,
    y = 38 + dy,
    hx = x - 12 - round(reach * 0.5),
    hy = y - 16 - round(lift * 0.3)
  const tx = Math.min(x + 19, 69),
    ty = y - 8 + curl + round(lift * 0.37)
  q.chain(
    [
      [x + 3, y + 4],
      [tx - 6, y + 8],
      [tx + 1, y + 3],
      [tx + 3, ty],
    ],
    [3, 2, 1],
    'klaj'
  )
  q.at(tx, ty - 5, ['...kkk..', '..kjahk.', '.khhalak', 'khjjjllk', 'kllalkkk', 'kk.kk...'])
  leg(q, x - 4, y + 2, x - 7, true)
  leg(q, x + 4, y + 2, 53 + round(dx * 0.2))
  membrane(q, x + 4, y, x + 7, y - 10 - round(lift * 0.53), Math.min(14, 70 - x), 3, false)
  const a = x - 14 - round(reach * (heavy ? 1.24 : 1)),
    b = Math.min(48, y + 3 - lift)
  rake(q, x - 6, y - 5, a, b, -4)
  q.at(x - 9, y - 7, chest)
  q.at(hx - 3, hy - 5, horn)
  q.at(hx, hy, helm)
  q.at(
    hx + 11,
    hy - 6,
    horn.map((row) => row.split('').reverse().join(''))
  )
  if (hit || (clip === 'idle' && i === 6)) q.line('k', hx + 1, hy + 7, hx + 11, hy + 7)
  const back = tick >= -1 && tick <= 2
  const handX = back ? x - 7 - reach : x + 6 + round(lift * 0.37),
    handY = Math.min(48, back ? y + 1 + round(lift * 0.45) : y + 4 - round(lift * 0.45))
  rake(q, x + 4, y - 3, handX, handY, back ? 1 : 5)
  q.at(x + 1, y - 6, ['..kkkkk.', '.khwyykk', 'khtooogk', 'kyoggott', 'koottkkk', '.kkk....'])
  if (heavy) {
    if (tick < -1) flame(q, a, b - 4, i, Math.max(0, i - 2))
    if (tick >= -1 && tick <= 2) {
      const fx = [a - 1, 8, 6, 5][tick + 1]
      flame(q, fx, 42 + round(lift * 0.3), i, 9)
      q.line('f', a + 3, y + 5, fx, y + 1)
      q.line('y', a, y + 4, fx, y + 2)
    }
  } else if (tick >= -1 && tick <= 1) {
    for (let j = 0; j < 3; j++) {
      const X = a - 11 + j * 3,
        Y = b - 8 + j * 4
      q.line('f', X, Y, X + 8, Y - 9)
      q.line('y', X + 1, Y - 2, X + 4, Y - 6)
    }
  }
}
const carapace = {
  ...base,
  l: '#58304d',
  a: '#b55635',
  j: '#ed842e',
  h: '#ffca49',
  u: '#fff59e',
  m: '#774994',
  s: '#c579f5',
  n: '#54265e',
}
const segment = ['..kkkk..', '.kuhhjk.', 'khjjjjjk', 'kjjaaalh', 'kajalljk', '.klllak.', '..kkk...']
const pincer = [
  'kkk..............',
  '.khkk....kkkkk...',
  '.klhhkkkkhhhjuk..',
  '..kajhhhhhjjjjuk.',
  '...klajjjjjajahjk',
  '....kkljaaallahjk',
  '......kllaahjaalk',
  '.......kklljjalk.',
  '.........kkllkk..',
  '...........kk....',
]
const scute = [
  '.............kkkkkkk.....',
  '.........kkkkhjkkwhhkk...',
  '....kkkkkhhjjjakjhjjjhk..',
  '..kkhhuhhjjjajllkjjaahjk.',
  '.khuhhhhjjjakjalkaaalajk.',
  'khllllaajhjaljakkallllak.',
  'kllggklaaajllalklaalllak.',
  'kgWygkkljjklalkllallllk..',
  'kgyfkklajalkkllkllllkk...',
  '.kkklajallllllllllkk.....',
  '.kjkjkkllkklllkkkk.......',
  '.kkk...kk..kkk...........',
]
const bead = ['.kkk.', 'khuhk', 'kajak', 'kalkk', '.kkk.']
function skitter(q, x, y, j, far, lift, dx) {
  const d = j < 2 ? -1 : 1,
    spread = (j % 2 ? 20 : 12) + (far ? -2 : 0)
  const delta = round(dx * (j % 2 ? 0.53 : 0.33))
  const joint = x + d * (spread - 5) + delta / 2
  const ky = y - (j % 2 ? 7 : 4) - round(lift * 0.51) + (far ? 2 : 0)
  const foot = x + d * spread + delta
  const segments = [
    [x + d * 3, y + 1],
    [joint, ky],
    [foot, 52],
  ]
  q.chain(segments, [2, 1], far ? 'kva' : 'klj')
  q.line(far ? 'b' : 'h', joint - 2, ky, joint + 1, ky - 1)
  q.line(far ? 'b' : 'a', joint, ky + 1, foot, 51)
  if (!far) q.line('j', joint, ky + 1, joint + d * 2, round((ky + 53) * 0.5))
  q.line('k', foot, 52, foot + d, 54)
}
function pinch(q, x, y, u, v, gap, far) {
  q.chain(
    [
      [x, y],
      [x - 4, y - 5],
      [u + 6, v],
    ],
    [4, 3],
    far ? 'kvl' : 'klaj'
  )
  const tip = u - 8,
    jawY = v - 1 - gap
  q.at(tip, jawY - 5, pincer)
  q.poly(
    'k',
    [u + 5, v - 3],
    [u + 7, v + 2],
    [u + 2, v + 5],
    [tip + 2, v + 4],
    [tip, v + 1],
    [u - 4, v + 2],
    [u, v + 2]
  )
  q.poly('a', [u + 4, v - 2], [u + 5, v + 1], [u + 2, v + 4], [tip + 3, v + 3], [u, v + 3])
  q.line('h', u + 3, v + 1, u - 4, v + 3)
  q.at(u + 4, v - 3, bead)
}
function sting(q, x, y, tx, ty, ay, heavy) {
  const nodes = [[x, y]]
  // Tip follows the lifted arc then drives straight down past the eye.
  const u = clamp(x + 14, 0, 75),
    v = ay + 1
  for (let j = 1; j <= 10; j++) {
    const t = j / 10,
      s = 1 - t
    nodes.push([
      round(s * s * s * x + 3 * s * s * t * u + 3 * s * t * t * (u - 3) + t * t * t * tx),
      round(s * s * s * y + 3 * s * s * t * v + 3 * s * t * t * (v - 6) + t * t * t * ty),
    ])
  }
  q.chain(nodes, [3, 3, 3, 3, 3, 3, 3, 3, 3, 3], 'kla')
  for (let j = 1; j < nodes.length; j++) q.at(nodes[j][0] - 3, nodes[j][1] - 3, segment)
  q.at(tx - 7, ty - 3, [
    '....kkkkkk..',
    '..kkhhjjjak.',
    '.khhjjaaaljk',
    'kjjjlakllaak',
    'kjaksssnkkk.',
    'klksWssnk...',
    'kkkmsnnk....',
    '..knmnk.....',
    '..kkmk......',
    '...kk.......',
  ])
  q.poly('k', [tx - 4, ty + 4], [tx - 8, ty + 7], [tx - 9, ty + 12], [tx - 3, ty + 7])
  q.line(heavy ? 'W' : 's', tx - 4, ty + 6, tx - 7, ty + 9)
}
export function scorpion(p, clip, i) {
  const q = ink(p, carapace),
    { dx, dy, reach, lift, open, heavy, tick, curl, hit } = key(clip, i)
  const x = 48 + dx,
    y = 43 + dy
  const strike = heavy && tick >= -1 && tick <= 2
  const tx = strike ? [31, 13, 12, 24][tick + 1] : x - 2 + round(0.8 * lift) + curl
  const ty = strike ? [12, 26, 31, 27][tick + 1] : 18 + round(dy * 0.45) - round(lift * 0.63)
  sting(q, x + 9, y - 2, tx, ty, clamp(11 - lift, 6, 15), heavy)
  if (strike && tick >= 0) {
    q.line('s', tx - 7, ty + 12, tx - 11, ty + 15)
    q.dot('W', tx - 9, ty + 14)
    q.dot('m', tx - 1, ty + 16)
  }
  skitter(q, x, y, 2, true, lift, dx)
  skitter(q, x, y, 1, true, lift, dx)
  pinch(q, x - 8, y - 2, x - 18 - round(reach * 0.62), y - 10 + round(lift * 0.35), round(open * 0.4), true)
  q.at(x - 13, y - 7, scute)
  skitter(q, x + 1, y + 1, 3, false, lift, dx)
  skitter(q, x + 1, y + 1, 2, false, -lift, dx)
  skitter(q, x + 6, y + 4, 0, false, -lift, dx)
  pinch(q, x - 1, y + 1, x - 14 - reach, Math.min(49, y + 4 - round(lift * 0.27)), round(open * 0.7), false)
  q.at(x - 13, y - 6, ['.kkkkkkk', 'khhjjajk', 'kakkkklk', 'kkyrkkfk', 'kgWygkkk', 'klfgkllk', '.kkkkak.'])
  if (hit) q.line('k', x - 11, y - 2, x - 7, y - 2)
  if (!heavy && tick === 0) {
    q.line('y', x - 17 - reach, y - 1, 3, y - 6)
    q.line('W', x - 16 - reach, y + 1, 5, y + 4)
  }
}
// The dusk widow's silk is attached to the two forward wrists, not the mouth.
const moon = {
  ...base,
  l: '#353264',
  a: '#544e99',
  j: '#7f7dd4',
  h: '#c4bfff',
  u: '#ffe6fa',
  r: '#c61349',
  f: '#fe3760',
  o: '#ff8276',
  g: '#ffa744',
  s: '#88eafd',
  m: '#477dc1',
  n: '#325181',
}
const abdomen = [
  '..........kkkkkkkk.........',
  '.......kkkhhuuuhhhkk.......',
  '.....kkhhjjaaaajjjhhkk.....',
  '...kkhhjjaaaaaaaaaajjjk....',
  '..khhjjalllkkkkklllaaajkk..',
  '.khujjallkkssssskklllaajjk.',
  '.khjjalkkshuuuuuhskklaaajk.',
  'khjjallksuuhhhhhuhsklllajak',
  'khjallkshuhhhhhhhuumklllaak',
  'kjjaalkshhkkhhkkhhsmklllaak',
  'kjaallkshhkkhhkkhhsmklllaak',
  'kajlllvkshhhkkhhhsnkvlllaak',
  'kaalllvvkshhhhhhsnkvvvllalk',
  'klalllvvvknshshmnkvvvllallk',
  '.klallvvvkvnknknkvvvvllalk.',
  '.kllallvvvvvvvvvvvvvllallk.',
  '..kllallvvvvvvvvvvvlllllk..',
  '...kklllallvvvvlallllkkk...',
  '.....kkklllllllllllkk......',
  '........kkkkkkkkkkk........',
]
const mask = [
  '.....kkkkkkk.....',
  '...kkjhhjjjakk...',
  '.kkjjjjjaajjaakk.',
  'khjjllaklllajjlkk',
  'kjakkrkkkrkkllllk',
  'kllkfgkkrfgkklalk',
  'klkkkkkkkkkkfgklk',
  'kkorrrkorrkkrrklk',
  'kfoWgrkoWgokkkllk',
  'krffrkkrffrklllk.',
  '.kkkkllkkklllvk..',
  '..kklllaallvkk...',
  '....kkkkkkkk.....',
]
const joint = ['..kkk..', '.khujk.', 'khjjaak', 'kjalalk', '.klaak.', '..kkk..']
function arm(q, body, knee, tip, low) {
  const [X, Y] = knee,
    [u, v] = tip
  q.chain([body, knee, [u, Math.min(52, v)]], [3, 2], low ? 'kvla' : 'klaj')
  q.line(low ? 'a' : 'h', X, Y, u, v - 1)
  q.line('k', u, v - 1, u - 1, v)
  if (!low) q.at(X - 3, Y - 2, joint)
}
export function spider(p, clip, i) {
  const q = ink(p, moon),
    { dx, dy, reach, lift, open, heavy, tick, curl, hit } = key(clip, i)
  const x = 48 + dx,
    y = 40 + dy
  const hx = x - 17 - round(reach * 0.64),
    hy = y - 7 - round(lift * 0.47)
  const body = [x, y]
  for (const sign of [-1, 1]) {
    arm(q, body, [x + sign * 11, y - 9 + curl], [x + sign * 17, 53], true)
    arm(q, body, [x + sign * 16, y - 8 - curl], [x + sign * 21, 54], true)
  }
  q.at(x - 4, y - 18 - round(curl * 0.5), abdomen)

  const Y = Math.min(50, hy + 11),
    F = hx + 4
  for (const sign of [-1, 1]) {
    const A = F + sign * (3 + round(open * 0.4))
    q.poly('k', [A - 2, Y - 2], [A + 2, Y - 2], [A + 1, Y + 1], [A - 3, Y + 4], [A - 1, Y])
    q.line('h', A, Y - 1, A - 1, Y + 1)
  }
  const right = Math.min(76, x + 21)
  arm(q, body, [right - 1, y - 5 + round(lift * 0.4)], [right, 54], false)
  arm(q, body, [x + 7, y - 1 - round(lift * 0.41)], [x + 11, 54], false)
  const front = [x - 20 - round(reach * 0.74), Math.min(54, 50 - round(lift * 0.45))]
  const wrist = [x - 16 - round(reach * 0.45), y - 10 - round(lift * 0.33)]
  const tip = tick >= -1 && tick <= 2 ? [x - 23 - reach + (heavy ? 11 : 0), 39 + round(open * 0.5)] : front
  const baseX = x - 3,
    baseY = y + 3
  arm(q, [baseX, baseY], wrist, tip, false)
  arm(q, [baseX + 1, baseY + 1], [x - 3, y + 1], [x - 6, 54], false)
  q.at(hx, hy, mask)
  if (hit || (clip === 'idle' && i === 5)) {
    q.line('k', hx + 1, hy + 8, hx + 10, hy + 8)
  }
  if (heavy && tick >= -2 && tick <= 2) {
    const xx = tick < 0 ? tip[0] - 4 : 9
    const yy = tick < 0 ? tip[1] - 6 : 37
    const radius = [4, 5, 11, 13, 12][tick + 2]
    const threads = []
    for (let j = 0; j < 6; j++) {
      const X = xx + round(radius * 0.62 * Math.cos((j * Math.PI) / 3))
      const Y = yy + round(radius * Math.sin((j * Math.PI) / 3))
      q.line(j % 2 ? 'n' : 'm', X, Y, ...tip)
      q.line(j % 2 ? 's' : 'h', X, Y, xx, yy)
      threads.push([X, Y])
    }
    for (let j = 0; j < 6; j++) {
      const [a, b] = threads[j],
        [c, d] = threads[(j + 1) % 6]
      q.line(j % 2 ? 's' : 'h', a, b, c, d)
      q.line('s', (a + xx) / 2, (b + yy) / 2, (c + xx) / 2, (d + yy) / 2)
    }
    q.line('W', xx, yy, xx + 4, yy - 3)
  } else if (tick === 0) {
    q.line('s', tip[0], tip[1], 9, 31)
    q.line('W', tip[0] + 3, tip[1], 11, 35)
  }
}
