// Roadside enemies face left. The near hand and the far foot lead the cut.
// Hip, neck, lead boot, lift, weapon pivot, angle and free hand are keyed
// separately. The stage translates the whole stance on contact.
const P = {
  k: '#120e20',
  d: '#261930',
  b: '#483046',
  m: '#7b4444',
  l: '#b66438',
  o: '#ef923b',
  y: '#ffcc68',
  Y: '#fff3aa',
  r: '#852134',
  R: '#d5332c',
  F: '#ff6d36',
  W: '#fffde5',
  w: '#ead9bd',
  u: '#b9a291',
  s: '#7f6e79',
  v: '#364063',
  a: '#546a90',
  c: '#95b8d1',
  C: '#d3f3ed',
  z: '#254238',
  g: '#4f7028',
  G: '#84ac27',
  h: '#bbdb3c',
  H: '#ebf778',
  n: '#175875',
  t: '#2484a1',
  T: '#46cede',
  I: '#a2fbff',
  q: '#135056',
  e: '#178479',
  E: '#52bfa1',
  A: '#a3e9b7',
  V: '#44245e',
  p: '#7e368c',
  f: '#b761b5',
  L: '#f3a0c6',
}
const idle = [
  [48, 42, 45, 20, 39, 0, 30, 37, -126, 54, 40],
  [48, 41, 45, 19, 39, 0, 30, 36, -126, 54, 39],
  [48, 41, 44, 18, 39, 0, 30, 35, -125, 53, 38],
  [47, 41, 44, 18, 39, 0, 29, 35, -123, 53, 39],
  [47, 42, 44, 19, 39, 0, 29, 36, -122, 53, 40],
  [47, 43, 44, 20, 39, 0, 29, 37, -122, 53, 41],
  [48, 43, 45, 21, 39, 0, 30, 38, -123, 54, 41],
  [48, 42, 46, 21, 39, 0, 31, 38, -125, 55, 40],
]
const poses = {
  idle,
  slash: [
    [49, 42, 46, 20, 39, 0, 33, 37, -119, 53, 40],
    [51, 43, 50, 21, 40, 0, 38, 35, -100, 52, 38],
    [53, 44, 53, 22, 42, 1, 54, 30, -73, 49, 38],
    [47, 41, 44, 18, 35, 3, 32, 27, -132, 55, 39],
    [40, 42, 35, 21, 29, 0, 21, 36, -177, 52, 40],
    [39, 44, 34, 24, 29, 0, 22, 42, -202, 52, 42],
    [40, 44, 36, 24, 29, 0, 26, 43, -203, 51, 43],
    [43, 43, 39, 22, 33, 2, 29, 42, -177, 52, 42],
    [46, 42, 42, 20, 38, 1, 29, 39, -151, 52, 40],
    [47, 42, 44, 20, 39, 0, 30, 38, -132, 53, 40],
  ],
  heavy: [
    [49, 44, 46, 23, 39, 0, 33, 40, -143, 52, 40],
    [50, 45, 48, 24, 39, 0, 40, 40, -106, 49, 39],
    [52, 44, 51, 22, 40, 0, 58, 30, -43, 43, 38],
    [53, 41, 53, 17, 41, 2, 61, 20, -39, 43, 35],
    [53, 39, 54, 15, 41, 4, 59, 16, -52, 42, 32],
    [46, 38, 44, 14, 33, 4, 36, 18, -114, 50, 34],
    [38, 44, 34, 24, 28, 0, 21, 41, -191, 49, 41],
    [38, 46, 33, 26, 28, 0, 23, 44, -196, 49, 43],
    [39, 46, 33, 27, 28, 0, 25, 45, -181, 49, 44],
    [41, 45, 36, 25, 30, 0, 27, 42, -165, 50, 42],
    [44, 44, 39, 23, 34, 2, 29, 40, -148, 52, 41],
    [47, 42, 43, 21, 39, 0, 30, 37, -129, 53, 40],
  ],
  hurt: [
    [52, 42, 55, 18, 42, 3, 37, 39, -146, 62, 33],
    [54, 43, 59, 19, 44, 3, 44, 42, -184, 66, 31],
    [52, 45, 53, 24, 41, 1, 38, 43, -166, 60, 38],
    [49, 43, 47, 22, 39, 0, 31, 39, -143, 55, 41],
  ],
}
function pipe(p, x, y, X, Y, width, color) {
  for (let dx = -width; dx <= width; dx++) {
    const hh = width - Math.floor(Math.abs(dx) * 0.66)
    for (let dy = -hh; dy <= hh; dy++) p.line(x + dx, y + dy, X + dx, Y + dy, P[color])
  }
}
function bone(p, x, y, X, Y, tone, width = 2) {
  pipe(p, x, y, X, Y, width, 'k')
  pipe(p, x, y, X, Y, width - 1, tone[0])
  p.line(x - 1, y, X - 1, Y, P[tone[1]])
  p.line(x - 1, y - 1, Math.round((x + X) / 2) - 1, Math.round((y + Y) / 2) - 1, P[tone[2]])
}
function legs(p, pose, tone, foot) {
  const [x, y, , , front, lift] = pose
  for (const dir of [1, -1]) {
    const X = dir === 1 ? 56 : front,
      Y = dir === 1 ? 51 : 51 - lift
    const knee = Math.round((x + X) * 0.5) + dir * 2
    const ky = Math.round((y + Y) * 0.5) - (dir === 1 ? 0 : 2)
    bone(p, x + 2 * dir, y, knee, ky, tone)
    bone(p, knee, ky, X, Y, tone, tone === green ? 3 : 2)
    p.stamp(X - 5, Y - 1, foot, P)
  }
}
function fist(p, x, y, tone) {
  const [a, b, c] = tone
  p.stamp(x - 3, y - 2, ['.kkkkk.', 'kCBCBak', 'kBBBAAk', 'kABAAak', '.kaakk.', '..kk...'], {
    k: P.k,
    a: P.d,
    A: P[a],
    B: P[b],
    C: P[c],
  })
}
function swing(p, x, y, degrees) {
  const a = (degrees * Math.PI) / 180
  const at = (u, v = 0) => [
    x + Math.round(Math.cos(a) * u - Math.sin(a) * v),
    y + Math.round(Math.sin(a) * u + Math.cos(a) * v),
  ]
  return {
    line: (color, u, v, U, V) => p.line(...at(u, v), ...at(U, V), P[color]),
    shape: (color, ...points) =>
      p.poly(
        points.map((pt) => at(...pt)),
        P[color]
      ),
  }
}
function trail(p, clip, i, colors) {
  if (clip !== 'slash' && clip !== 'heavy') return
  const heavy = clip === 'heavy',
    t = i - (heavy ? 6 : 4)
  if (t < -1 || t > 1) return
  const start = t < 0 ? -0.85 : t === 0 ? 0.42 : 1.43
  for (let j = 0; j <= 42; j++) {
    const a = start + j * (t === 1 ? 0.01 : 0.036),
      r = heavy ? 37 : 34
    const w = Math.floor(j / (t === 0 ? 10 : 21))
    for (let n = 0; n <= w; n++) {
      const X = 42 - Math.sin(a) * (r - n),
        Y = (heavy ? 40 : 37) - Math.cos(a) * (r - n)
      p.dot(X, Y, P[colors[n === 0 ? 0 : n === 1 ? 1 : 2]])
    }
  }
}
const green = ['g', 'G', 'h']
const gobHead = [
  '......kkkkkkkkk...............',
  '....kkhHHHhhhGGkk............k',
  '...khhhhhhhGGGGGGk........kkhk',
  'kkkhhGGhhhGGGggGGGkkkkkkkhhGk.',
  'khhGGggGGGGGGgggGhhhHHhhGGGk..',
  '.kggkkkgggkkkkgggGGlmlolGgk...',
  '..kkkYkkkkoYkkkgGGgmmlGggk....',
  '...kgokkgkoYkkkgghGblGgkk.....',
  '..kHGhGgggkkkkgGhGggggko......',
  '.khGGGghhGGGGGGGgggggkyk......',
  'khhGGGggggkkWkGGggzgk.oy......',
  '.kggkkkddkkWwkGggzzkk.........',
  '..kkwwkddmmwkgGggzk...........',
  '...kuggkrrrkgGGggzk...........',
  '....kGGGGGGGgggzzk............',
  '.....kkggggggzzkk.............',
  '.......kkkkkkkk...............',
]
const gobCoat = [
  '...kkkkkkkk....',
  '..kRRYFRRRrkk..',
  '.kFrrRRrrrmllk.',
  'kggmmrrbbloylk.',
  'khGGgbbloymlbk.',
  'kGGGbloymlbgzk.',
  'kgGbloymlbgzzk.',
  'kgboYmlbGggzk..',
  '.kkolbkmmmbbkk.',
  '.kmmkkoyokmmmk.',
  '.kbmbkoYokbbbk.',
  'kdbbrkkkkrbddk.',
  'kdrRrrk.klRrdk.',
  'kkrrkk...krrkk.',
  '.kkk......kkk..',
]
const gobBoot = ['...kGhGk', '..kGGggk', '.kwhGggk', 'kWwHggzk', 'kkkkkkkk']
function club(p, x, y, a) {
  const { shape, line } = swing(p, x, y, a)
  shape('k', [-5, -1], [5, -2], [10, -4], [15, -4], [18, -1], [17, 3], [13, 5], [6, 3], [-5, 2])
  shape('m', [-4, 0], [11, -3], [15, -3], [17, -1], [16, 2], [12, 4], [6, 2], [-4, 1])
  shape('l', [3, 0], [11, -3], [15, -3], [16, 0], [13, 2], [9, 1])
  line('o', 8, -1, 14, -2)
  line('y', 11, -2, 14, -2)
  line('b', 10, 2, 15, 1)
  line('m', 8, 0, 11, -1)
  for (const j of [6, 7, 13, 14]) {
    line(j === 6 || j === 13 ? 'v' : 'k', j, -(j > 10 ? 4 : 3), j, j > 10 ? 4 : 3)
    line('c', j, -(j > 10 ? 3 : 2), j, 0)
  }
  line('W', 13, -3, 13, -2)
  shape('k', [9, -3], [11, -7], [12, -3])
  line('w', 11, -5, 11, -3)
}
export function goblin(p, clip, i) {
  const pose = poses[clip][i],
    [x, y, h, t, , , X, Y, a, F, G] = pose
  trail(p, clip, i, 'yoR')
  legs(p, pose, green, gobBoot)
  bone(p, x + 4, y - 5, F, G, green)

  const flick = [0, 1, 2, 1, -1, -2, -1, 0][i % 8]
  p.poly(
    [
      [x + 3, y - 9],
      [x + 12, y - 12 + flick],
      [x + 19, y - 11 + flick],
      [x + 14, y - 8 + flick],
      [x + 16, y - 5 + flick],
      [x + 6, y - 6],
    ],
    P.k
  )
  p.poly(
    [
      [x + 4, y - 8],
      [x + 12, y - 11 + flick],
      [x + 16, y - 11 + flick],
      [x + 12, y - 8 + flick],
      [x + 14, y - 7 + flick],
      [x + 6, y - 7],
    ],
    P.R
  )
  p.line(x + 5, y - 9, x + 12, y - 10 + flick, P.F)
  p.stamp(x - 7, y - 11, gobCoat, P)
  bone(p, x - 2, y - 8, h - 2, t + 10, green, 3)
  p.stamp(h - 12, t - 3, gobHead, P)
  if ((clip === 'idle' && i === 5) || (clip === 'hurt' && i < 2)) {
    p.line(h - 6, t + 3, h - 6, t + 4, P.k)
    p.rect(h - 2, t + 3, 2, 2, P.k)
  }
  const elbow = Math.round((X + x) / 2) + 3,
    ey = Math.min(47, Math.round((Y + y - 7) / 2) + 3)
  bone(p, x - 4, y - 7, elbow, ey, green, 3)
  bone(p, elbow, ey, X, Y, green)
  club(p, X, Y, a)
  fist(p, X, Y, green)
  if (F >= x + 3) fist(p, F + 2, G + 1, green)
}

const skull = [
  '.....kkkkkkkk....',
  '...kkwWWWWwwwkk..',
  '..kwwWWWWwwwwwuk.',
  '.kwWWWWWwwwuwuuk.',
  '.kwwWWWwwuwuussk.',
  '.kuwwwwwwusussuk.',
  'kksuswwwuussksuk.',
  'kkkwwuskkkuukusk.',
  'kIkwwkdddkwwuusk.',
  'kTkwwkIITkuussk..',
  '.kukwknnnkuusk...',
  '..kdkukkkwuuk....',
  '..kkkwwwuuuk.....',
  '..kWwWwsuuk......',
  '..kukuukkuk......',
  '..kkkkk.kk.......',
]
const ribs = [
  '...kkkkkkkkk...',
  '..kTTTttTTtnkk.',
  '.kttnnnnnttnnk.',
  '..kkkkkkkkkkk..',
  '...kWuwwwwwuk..',
  '.kkWWkdddksk...',
  'kwuwwkwwwuukk..',
  '.kdkukkkkkssk..',
  '.kwWwkwWwuuk...',
  '..kswkkkkssk...',
  '...kuksuuuk....',
  '...kwkkkkk.....',
  '...kswuk.......',
  '..kkkkkkkkkk...',
  '.kmlomoylmmlk..',
  '.kbmbkoYobbbk..',
  '..kwukkkksuk...',
  '...kuukkusk....',
  '....kk..kk.....',
]
const buckler = [
  '....kkkkkk....',
  '..kkwyyyywkk..',
  '.kyocCCccsook.',
  '.koacaaavcakkk',
  'kowavvkkavcsok',
  'kycvkkYokvvaok',
  'kycvkYWWokvaok',
  'kyavkoYookvvok',
  'klcvvklmkvvvmk',
  'klcavvkvvvvvmk',
  '.klyvaaaavomk.',
  '.kmoycaaolmmk.',
  '..kkllmmlmkk..',
  '....kkkkkk....',
]
const boneBoot = ['....kwsk', '...kwukk', '.kkwwusk', 'kwWuwuuk', 'kkkkkkkk']
const boneTone = ['s', 'u', 'W']
function coldIron(p, x, y, a) {
  const { line, shape } = swing(p, x, y, a)
  shape(
    'k',
    [-5, -2],
    [2, -2],
    [2, -5],
    [5, -5],
    [6, -2],
    [19, -2],
    [23, 0],
    [18, 3],
    [6, 3],
    [5, 5],
    [2, 5],
    [2, 2],
    [-5, 2]
  )
  line('m', -4, -1, 3, -1)
  line('y', -4, 0, 4, 0)
  line('u', -4, -1, -4, 1)
  shape('a', [4, -1], [18, -1], [21, 0], [18, 2], [5, 2])
  line('C', 5, 1, 19, 1)
  line('W', 6, 1, 14, 1)
  line('c', 6, 2, 16, 2)
  line('T', 7, 0, 19, 0)
  line('l', 3, -4, 3, 4)
  line('y', 4, -4, 4, 4)
  line('I', 4, -1, 4, 1)
}
const stab = [
  [34, 37, -118],
  [39, 38, -140],
  [42, 39, -158],
  [31, 37, -171],
  [24, 35, -180],
  [25, 35, -182],
  [29, 37, -186],
  [34, 37, -173],
  [35, 37, -145],
  [34, 36, -128],
]
const cleave = [
  [34, 39, -133],
  [37, 38, -109],
  [55, 26, -70],
  [59, 24, -48],
  [59, 22, -55],
  [34, 24, -117],
  [25, 38, -187],
  [26, 43, -200],
  [28, 44, -193],
  [31, 43, -175],
  [33, 40, -151],
  [34, 38, -127],
]
export function skeleton(p, clip, i) {
  const pose = poses[clip][i],
    [x, y, h, t, , , hand, dy, deg, F, G] = pose
  const [X, Y, a] =
    clip === 'slash'
      ? stab[i]
      : clip === 'heavy'
        ? cleave[i]
        : clip === 'idle'
          ? [hand + 3, dy, deg + 6]
          : [hand, dy, deg]
  const skullX = h - 9,
    skullY = t - 6
  if (clip === 'heavy') trail(p, clip, i, 'ICT')
  if (clip === 'slash' && (i === 4 || i === 5)) {
    p.line(i === 4 ? 8 : 16, 31, 28, 31, P.T)
    p.line(i === 4 ? 13 : 21, 39, 31, 39, P.I)
    p.line(i === 4 ? 15 : 27, 29, 33, 29, P.n)
  }
  legs(p, pose, boneTone, boneBoot)
  const elbow = Math.round((X + x) / 2) + 1
  const ey = Math.min(45, Math.round((Y + y - 9) / 2) + 4)
  bone(p, x - 4, y - 12, elbow, ey, boneTone)
  bone(p, elbow, ey, X, Y, boneTone)
  coldIron(p, X, Y, a)
  fist(p, X, Y, boneTone)
  const wave = [1, 0, -1, -2, -1, 1, 2, 2][i % 8]
  const tail = x + 20
  p.poly(
    [
      [x + 2, y - 16],
      [x + 11, y - 16],
      [tail, y - 10 + wave],
      [tail - 6, y - 10 + wave],
      [tail - 3, y - 6 + wave],
      [x + 4, y - 11],
    ],
    P.k
  )
  p.poly(
    [
      [x + 4, y - 15],
      [x + 11, y - 15],
      [tail - 3, y - 11 + wave],
      [tail - 8, y - 11 + wave],
      [tail - 5, y - 8 + wave],
      [x + 5, y - 12],
    ],
    P.t
  )
  p.line(x + 8, y - 15, x + 14, y - 13 + wave, P.T)
  bone(p, x, y - 11, skullX + 9, skullY + 12, boneTone)
  p.stamp(x - 7, y - 15, ribs, P)
  p.stamp(skullX, skullY, skull, P)
  if (clip === 'heavy' || clip === 'slash') {
    p.rect(skullX + 6, skullY + 9, 3, 1, P.I)
    p.line(skullX + 8, skullY + 9, skullX + 11, skullY + 9, P.T)
  }
  const jaw = clip === 'hurt' || (clip === 'heavy' && i > 4 && i < 9) ? 2 : Math.max(0, wave - 1)
  p.rect(skullX + 2, skullY + 13, 10, 2 + jaw, P.k)
  p.line(skullX + 3, skullY + 13, skullX + 6, skullY + 13, P.w)
  p.stamp(skullX + 1, skullY + 14 + jaw, ['.kkkkkkkksk', 'kwwuwuwwuk.', '.kuuusskk..', '..kkkkk....'], P)
  const shieldX = Math.max(F - 1, x + 4)
  bone(p, x + 4, y - 11, shieldX, G - 3, boneTone)
  p.stamp(shieldX - 7, G - 10, buckler, P)
  if (clip === 'idle' && i === 2) p.line(shieldX - 4, G - 8, shieldX - 3, G - 9, P.W)
}

// The drowned sailor drags its back foot. During the bite, the lantern
// jaw opens before the neck extends, then closes as the spine uncoils.
const deadHead = [
  '.........kkk...kkk...',
  '......kkkoppkkkRFFk..',
  '....kkREELfRRRFRRpk..',
  '...kRAAEpkRRFRLfrkkk.',
  '..kAAEEEEkfkrrrkkAkk.',
  '.kAEEAEeeEkkkknEEEek.',
  '.kEEeeeeEeEEeqqeEeek.',
  'kqeqeeEEeeEeggeqkeeek',
  'kkqEqqqeeeeEEeEqkeqkk',
  'kHkqekkkkkqeEEEeqqqk.',
  'kgkEekdHhdkqeEeqeqkk.',
  'kkqeekdggdkEeeqqqkk..',
  '.kqkkeqkkkeeeqqqkk...',
  'kEeqkqeeEeeqqqzk.....',
  'kuwueeeqqqkzzzk......',
  '.kkwkukkwkddzk.......',
  '...k.kk.k.kkk........',
]
const coat = [
  '.....kkkkkkkkk...',
  '...kkeeeaapaaakk.',
  '..kEAAAeVvfpppVkk',
  '.keeeqVpffppppVVk',
  'kEEeqVfppVpVVpvVk',
  'keEqVpVbVpkVpbkVk',
  'kqqVpVukVpVkffVVk',
  '.kVVwwkVVVppppVbk',
  '..kpkqkkVffVbVbdk',
  '.kVukqeVfpVbbdbkk',
  '.kVVeeVppVbbdbbkk',
  'kpfpVVpVVVbbdbkk.',
  'kpVpkVdbdllylmkk.',
  'kdbmllyyoymbbdkk.',
  '.kkbdkyokddVdpk..',
  '.kfpkVVVpVbbVkk..',
  '.kpkVkpVkVVkkVkk.',
  '.kk.kVkVkVk..kVk.',
  '....kk.k.kk...kk.',
]
const deadBoot = ['..kkbbkk.', '.kEEeeqk.', 'kAEEqeek.', 'kwwuqeqkk', 'kkkkkkkkk']
const deadTone = ['q', 'e', 'A']
const grab = [
  [34, 38, 0],
  [38, 39, 1],
  [49, 30, 1],
  [30, 25, 2],
  [15, 36, 3],
  [18, 42, 2],
  [21, 44, 2],
  [29, 43, 1],
  [32, 40, 0],
  [33, 37, 0],
]
const bite = [
  [33, 38, 0],
  [35, 40, 0],
  [39, 42, 2],
  [41, 36, 3],
  [36, 30, 4],
  [24, 29, 5],
  [15, 39, 4],
  [18, 43, 0],
  [21, 42, 0],
  [23, 40, 0],
  [27, 39, 1],
  [29, 37, 0],
]
function claw(p, x, y, splay) {
  const wide = splay > 1
  p.stamp(
    x - 10,
    y - 4,
    wide
      ? [
          '....kkk.......',
          '...kAAEkkk....',
          '.kkkqEEEEekk..',
          'kAEeeEEEEEek..',
          'kkkqqeeeeeek..',
          '..keeqkeeqk...',
          '.kEekk.kkk....',
          '.kkk..........',
        ]
      : [
          '..............',
          '....kkkkkk....',
          '...kAAEeeeekk.',
          '..kEEeeqqqqek.',
          '.kEEkkkqeqkek.',
          '.kek..kek.kk..',
          '.kk...kk......',
          '..............',
        ],
    P
  )
  if (wide) p.line(x - 7, y - 2, x - 5, y - 2, P.Y)
}
export function zombie(p, clip, i) {
  const pose = poses[clip][i],
    [x, y, h, t, , , hand, dy] = pose
  const [X, Y, mouth] =
    clip === 'slash'
      ? grab[i]
      : clip === 'heavy'
        ? bite[i]
        : clip === 'idle'
          ? [hand, dy - 4, i % 7 < 3 ? 1 : 0]
          : [hand - 3, dy + 2, 2]
  const lean = clip === 'heavy' ? [0, 0, 0, 1, 2, -4, -14, -11, -8, -5, -3, -1][i] : 0
  const hx = h - 15 + lean,
    hy = t - 5
  legs(p, pose, deadTone, deadBoot)
  p.stamp(x - 1, y, ['.kkvbvvbk.', 'kbbv.vvbk.', 'kbbvbbkk..', '.kbvkk....', '..kk......'], P)
  const front = clip === 'hurt' ? X + 6 : Math.max(12, X - 3)
  const high = clip === 'idle' ? Y - 6 + [1, 1, 0, -1, -1, -1, 0, 1][i] : Math.min(47, Math.max(29, Y + 6))
  bone(p, x - 4, y - 9, front + 7, high + 2, deadTone, 3)
  bone(p, front + 7, high + 2, front, high, deadTone)
  claw(p, front, high, mouth)
  bone(p, x - 1, y - 10, hx + 14, hy + 13, deadTone, 4)
  p.stamp(x - 8, y - 13, coat, P)
  p.stamp(hx, hy, deadHead, P)
  if (clip === 'hurt' && i === 0) p.rect(hx + 7, hy + 10, 3, 1, P.Y)
  if (mouth > 0) {
    p.poly(
      [
        [hx + 2, hy + 16],
        [hx + 11, hy + 14],
        [hx + 12, hy + 17],
        [hx + 3, hy + 17 + mouth],
      ],
      P.k
    )
    p.line(hx + 5, hy + 16 + mouth, hx + 9, hy + 16, P.R)
  }
  p.stamp(
    hx + 1,
    hy + 15 + mouth,
    ['..k.k.k.kk..', '.kukwkukkqk.', 'kEEEeeqqqk..', '.kqqqqkkk...', '..kkkk......'],
    P
  )
  const elbowX = Math.min(x + 7, Math.round((x + X) / 2) + 6)
  const elbowY = Math.min(46, Math.round((Y + y - 6) / 2) + 5)
  bone(p, x + 5, y - 9, elbowX, elbowY, ['V', 'p', 'f'], 3)
  bone(p, elbowX, elbowY, X, Y, deadTone, 3)
  p.stamp(elbowX - 3, elbowY - 3, ['.kkkkk.', 'kfppfpk', 'kpVVVVk', 'kVeqekk', 'kkqqkk.'], P)
  claw(p, X, Y, 2)
  if (clip === 'slash' && i >= 3 && i <= 5) {
    for (let j = 0; j < 3; j++) {
      const bx = X - 8 + j * 3
      p.line(bx + 4, Y - 10, bx, Y - 6, P.e)
      p.line(bx, Y - 6, bx - 2, Y + 3, P.A)
      p.line(bx - 2, Y, bx - 1, Y + 5, P.T)
    }
  }
  if (clip === 'heavy' && i >= 5 && i <= 8) {
    const d = i - 5
    for (const [u, v] of [
      [-2, 4],
      [-1, 1],
      [3, -3],
    ]) {
      const dx = Math.max(1, hx - 3 + u - d * 3)
      p.line(dx, hy + 10 + v + d * 2, dx + 3, hy + 12 + v + d * 2, P.h)
      p.dot(dx - 1, hy + 10 + v + d * 2, P.H)
    }
  }
}

// Ember bat. Every downstroke bends the leading digit before the web follows.
// x, y, wing phase, gape, tucked feet. Body and hinged ears lead the dive.
const flight = {
  idle: [
    [48, 28, 0, 0, 1],
    [48, 27, 1, 0, 1],
    [47, 25, 2, 0, 0],
    [47, 24, 3, 0, 0],
    [47, 24, 4, 0, 0],
    [48, 25, 5, 0, 1],
    [49, 27, 6, 1, 1],
    [49, 28, 7, 0, 1],
  ],
  slash: [
    [48, 29, 0, 0, 0],
    [51, 29, 1, 0, 0],
    [53, 25, 2, 1, 1],
    [43, 24, 3, 2, 1],
    [28, 32, 4, 3, 2],
    [29, 32, 5, 3, 2],
    [33, 36, 6, 2, 1],
    [40, 34, 7, 1, 0],
    [45, 32, 0, 0, 0],
    [48, 30, 1, 0, 1],
  ],
  heavy: [
    [49, 30, 0, 0, 0],
    [50, 32, 1, 0, 0],
    [51, 29, 2, 0, 1],
    [53, 23, 3, 1, 1],
    [55, 17, 4, 2, 1],
    [42, 22, 5, 3, 2],
    [24, 37, 6, 3, 2],
    [24, 41, 7, 0, 2],
    [26, 40, 0, 0, 1],
    [33, 37, 1, 0, 1],
    [40, 34, 2, 0, 1],
    [46, 31, 3, 0, 0],
  ],
  hurt: [
    [52, 26, 4, 2, 0],
    [56, 23, 5, 3, 0],
    [54, 32, 6, 1, 1],
    [50, 33, 7, 0, 0],
  ],
}
const batFace = [
  '....kkkkkkkkk.......',
  '.kkkacaaaavvvkk..kk.',
  'kavvvaavvvvbbbkkak..',
  '.kkavvvbVbbvvvaak...',
  '.kbkkbdVbdkkkbvvak..',
  '.kFkVdkkkRoYkbbvk...',
  'koYkkbbkRoYYkbvbk...',
  '.kYkoffkFYykbbVddk..',
  'kddkoFkkrrkbVrdkk...',
  '.klkkbbbbbrooRdkk...',
  '..kywooooyylRkk.....',
  '...kkkkkkkkkk.......',
]
const fur = [
  '....kkkakkk......',
  '..kkavaavvbkk....',
  '.kffoFFRbbvvbk...',
  'koYyYyoooRRVbkk..',
  '.kYyyyoolRrVVkbk.',
  '.kRyyoolrVrVVbbvk',
  'kroooRrVVbVVVkbk.',
  '.kRRrVVVVbdVk.k..',
  '.krrVVVVbadbk....',
  '..kVVVvvbVbbk....',
  '...kbvbbdbbk.....',
  '....kbbbbkk......',
  '.....kkkk........',
]
const wings = [
  // Wrist, long finger, web spur, middle, heel
  [
    [11, -17],
    [24, -20],
    [20, -14],
    [21, -7],
    [14, 0],
  ],
  [
    [12, -14],
    [25, -19],
    [23, -10],
    [21, -3],
    [12, 5],
  ],
  [
    [13, -7],
    [26, -11],
    [24, -2],
    [20, 7],
    [12, 11],
  ],
  [
    [13, -1],
    [24, 6],
    [21, 10],
    [18, 15],
    [10, 16],
  ],
  [
    [12, 6],
    [21, 18],
    [16, 17],
    [12, 20],
    [7, 17],
  ],
  [
    [12, 2],
    [22, 21],
    [18, 14],
    [14, 12],
    [7, 11],
  ],
  [
    [12, -8],
    [25, 7],
    [20, 4],
    [16, 7],
    [10, 7],
  ],
  [
    [11, -15],
    [24, -9],
    [20, -7],
    [18, -1],
    [11, 3],
  ],
]
function wing(p, x, y, phase, sign, tuck) {
  const pts = wings[phase],
    near = sign === 1
  const span = Math.min(tuck === 2 ? 0.79 : 1, (near ? 78 - x : x - 1) / 26)
  const at = ([u, v]) => [x + sign * Math.round(u * span), y + v]
  const [w, t, b, c, d] = pts.map(at)
  const root = at([2, 5]),
    end = at([1, 10])
  const inset = (a, b) => [Math.round((a[0] + b[0]) / 2) - sign * 2, Math.round((a[1] + b[1]) / 2) - 3]
  const mid = (a, b) => [Math.round((a[0] + b[0]) / 2), Math.round((a[1] + b[1]) / 2)]
  const lobe = [t, b, c, d, end]
  p.poly([root, w, mid(w, d), end], P.V)
  for (let j = 0; j < 4; j++) {
    const A = lobe[j],
      B = lobe[j + 1],
      dip = inset(A, B)
    p.poly([w, A, dip, B], P.k)
    const one = mid(A, w),
      two = mid(B, w),
      inside = mid(w, dip)
    p.poly([w, one, mid(dip, one), dip, mid(dip, two), two], near ? P.p : P.V)
    p.poly([w, mid(w, one), inside, mid(w, two)], near ? P.f : P.p)
    p.line(...w, ...A, P.k)
    p.line(...w, ...one, near ? P.V : P.b)
    if (j > 0) p.line(...one, ...mid(one, A), near ? P.f : P.p)
  }
  bone(p, ...root, ...w, near ? ['v', 'a', 'c'] : ['b', 'v', 'a'], 2)
  bone(p, ...w, ...t, near ? ['V', 'a', 'c'] : ['b', 'v', 'a'], 1)
  p.stamp(w[0] - 2, w[1] - 4, ['..kk.', '.kyk.', 'kYok.', 'koyyk', '.kkk.'], P)
}
function ear(p, x, y, sign, t) {
  const at = (u, v) => [x + sign * u, y + Math.round(v + t * (u / 7))]
  const shape = (c, ...dots) =>
    p.poly(
      dots.map((a) => at(...a)),
      P[c]
    )
  shape('k', [-4, 0], [-3, -5], [3, -10], [7, -12], [6, -4], [2, 2], [-1, 3])
  shape('a', [-3, -1], [-2, -5], [5, -10], [5, -5], [1, 1])
  shape('V', [-1, -2], [4, -8], [4, -5], [1, 0])
  p.line(...at(1, -3), ...at(3, -6), P.f)
  p.line(...at(-2, -5), ...at(2, -8), P.c)
}
export function bat(p, clip, i) {
  const [x, y, phase, gape, tuck] = flight[clip][i]
  const head = x - 14 - (tuck === 2 ? 3 : 0),
    top = y - 4 + (tuck === 2 ? 3 : 0),
    z = phase < 3 ? 0 : 2
  wing(p, x - 2, y, phase, -1, tuck)
  for (const offset of [-4, 4]) {
    const fx = x + offset + tuck * 3,
      fy = y + 13 - tuck * 2
    bone(p, x + offset, y + 7, fx, fy, ['b', 'm', 'o'], 1)
    p.stamp(fx - 3, fy, ['.kkokk', 'kykYkk', 'kk.kk.'], P)
  }
  p.stamp(x - 6, y + 1, fur, P)
  wing(p, x + 3, y, phase, 1, tuck)
  ear(p, head + 6, top + 2, -1, z)
  ear(p, head + 14, top + 3, 1, z - 1)
  p.stamp(head, top, batFace, P)
  p.stamp(
    head + 1,
    top + 10,
    ['.kkkkkkkkkkk', '..kWwkkkWwk.', '..kwkddkwk..', '...kddddk...'].slice(0, 2 + Math.min(gape, 2)),
    P
  )
  if (gape > 1) {
    p.rect(head + 3, top + 13, 8, gape - 1, P.k)
    p.line(head + 4, top + 11 + gape, head + 8, top + 11 + gape, P.R)
  }
  p.stamp(head + 3, top + 12 + gape, ['.kkkkkkk', 'kkloolk.', '.kkkkk..'], P)
  if (clip === 'hurt') p.line(head + 7, top + 6, head + 12, top + 5, P.Y)
  if (clip === 'slash' && i >= 3 && i <= 6) {
    const distance = (i - 3) * 3
    for (const [dx, color] of [
      [0, 'Y'],
      [4, 'o'],
    ]) {
      const X = head - distance - dx,
        Y = top + 11
      p.line(X + 3, Y - 6, X, Y - 3, P[color])
      p.line(X, Y - 3, X, Y + 4, P[color])
      p.line(X, Y + 4, X + 3, Y + 7, P[color])
    }
  }
  if (clip === 'heavy' && i >= 5 && i <= 7) {
    for (let j = 0; j < 3; j++) {
      const XX = x + j * 6,
        YY = y - 9 + j * 2
      p.line(XX, YY, XX + 10, YY - 7, P.p)
      p.line(XX, YY, XX + 5, YY - 3, P.L)
    }
  }
}
