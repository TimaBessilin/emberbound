// Kestrel — sabre duellist. Teal silk, warm brass, cold moonlit steel.
// Pivots are measured from the belt. The leading foot lands on impact.
const C = {
  k: '#110e20',
  b: '#221d36',
  m: '#4b425f',
  a: '#726b89',
  s: '#969bc0',
  d: '#b9c5dc',
  l: '#e2eef4',
  W: '#fffce2',
  h: '#503146',
  t: '#793f33',
  r: '#ba6431',
  g: '#f4983b',
  y: '#ffda71',
  u: '#102942',
  v: '#095068',
  j: '#087884',
  n: '#0aa59f',
  c: '#38d9c3',
  e: '#95ffe1',
  Q: '#e4fff9',
}

// The lower visor hooks over the chin. Leave the bright eye between two
// broad dark clusters so it still reads at the native game size.
const helm = [
  '.......kkkkkk.....',
  '.....kkdWWllsk....',
  '....kdWlllddask...',
  '...kdllddssmdllk..',
  '..ksddsssmadWWWdk.',
  '..kassaaadWWdsgyk.',
  '.kmaaamsldyggyygyk',
  '.kmmbkgygrrrtkkkkk',
  '.kmbkyWgkkkkkkceek',
  '.kbbkgyrmmkkncekk.',
  '..kbmktmmdskkkdWk.',
  '..kmbbmmsldddlWlk.',
  '...kbbmasdmkskldk.',
  '....kbmmsdmkskdsk.',
  '.....kbbmadssdsk..',
  '......kkkmaadak...',
  '.........kkkkk....',
]
const dive = [
  '......kkkkk........',
  '....kkdWWllkk......',
  '...kdWlllddsak.....',
  '..kdlllddsaasdkk...',
  '..ksddssammdWllk...',
  '.kaasaamdWWlllddk..',
  '.kmmaadlddgyggggyk.',
  '.kbbkyygggrrttkkgk.',
  '.kbkyWgrkkkkkkkkkk.',
  '..kkgytmmkkkncceek.',
  '..kmktmasdskkkkdWk.',
  '..kbmmmsdldddlllk..',
  '...kbmasadmkskddk..',
  '....kbbmsdmksksk...',
  '.....kbbmmdssdsk...',
  '.......kkkmadak....',
  '..........kkkk.....',
]
const wing = [
  'kk...........',
  'kWkk.........',
  'kldykk.......',
  '.kllldkk.....',
  '.kslldddkk...',
  '..kassllldk..',
  'kkygggssdlkk.',
  '.kllssggskyWk',
  '..kaddddkgygk',
  '...kkssskrrk.',
  '....kllgrtk..',
  '.....kagkk...',
  '......kk.....',
]
const flyingWing = [
  'kkkkk..........',
  '.kWllkkk.......',
  '..kWldddkkk....',
  '...kkdssdddk...',
  '.kklygggssdlkk.',
  '...kdlldggskyWk',
  '....kkadddkgygk',
  '.....klssskrrk.',
  '......kllgrtk..',
  '.......kagkk...',
  '........kk.....',
]
const jacket = [
  '...kkkkkkkkkk...',
  '..kmdddddmmadk..',
  '.kmmaaslllllldk.',
  'kbmmmasgyWgddlk.',
  'kbbbmmdgygddakk.',
  '.kbmmmargyssmbk.',
  '..kkmmbagaymbk..',
  '...kkbbmgsdmk...',
  '...kbbmmsgybk...',
  '...kmmmdsamkk...',
  '..krrtttyygk....',
  '..krtttyWgrk....',
  '..kkbkkkgrbk....',
]
const leaningJacket = [
  '.....kkkkkkkkkk..',
  '....kmmmdmmmdssk.',
  '...kbbmasssdllddk',
  '..kbmmadgyWgddsk.',
  '.kbbbmmsdygssmk..',
  '.kbbmmmarggmbk...',
  '.kkbmmbagymbk....',
  '..kbbmmgsdmk.....',
  '..kbmmsgymk......',
  '.kmmmdsamkk......',
  '.krrtttyygk......',
  '.ktthhhygrk......',
  '.kkbkkkrtbk......',
]
const collar = [
  '..kkkkk.......kk.',
  '.kenccnkkkkkkkckk',
  'kcnjvvjnceeeccjnk',
  '.kjjuuvvjncnnnjk.',
  '..kvuuuvvjjccjk..',
  '...kkkkkuvjnnk...',
  '........kkkvk....',
]
const tassets = [
  '....kkkkkkkkk...',
  '...kssamkttrgk..',
  '..kddsmkjvyggk..',
  '..kasmkjnktrkdk.',
  '.kssmkjcnjkusak.',
  '.kgykjcnnjkkuvk.',
  'kgrkjnjjvvkgkkk.',
  'kkknnjjvyggk....',
  '..kjjvggkkk.....',
  '.kvygkkk........',
  '.kkkk...........',
]
const shoulder = [
  '...kkkkk..',
  '..kdWWllk.',
  '.klsylsdsk',
  'klyygasmak',
  'ksgraaambk',
  'kgraammkk.',
  'krmmkkk...',
  '.kkk......',
]
const glove = ['.kkk..', 'kldskk', 'kasmak', 'ksmmbk', '.kbbk.', '..kk..']
// Rear and lead greaves share the same belt line. The toe of the rear
// boot stays planted during the lunge while its heel lifts off the ground.
const hind = {
  stand: [
    '..........kkkkkkk',
    '.........kbbmmabk',
    '........kbaasamk.',
    '.......kbmmmmbk..',
    '......kkkkbbbk...',
    '.....kdllskkk....',
    '....kasssmak.....',
    '....kgygambk.....',
    '....krtmbbk......',
    '...klsammk.......',
    '...kdammbk.......',
    '..kksambk........',
    '.kldkbbbk........',
    'kleldmmmk........',
    'kaaaabbk.........',
    'kkkkkkk..........',
  ],
  coil: [
    '.......kkkkkkk.',
    '.....kkmmmmmbk.',
    '....kbaassammk.',
    '...kbbmmmbbkk..',
    '...kmmmbkkk....',
    '..kdlldsk......',
    '..ksaaadk......',
    '...kgygak......',
    '...krtaak......',
    '...kadsmk......',
    '...kdammbk.....',
    '...ksambbk.....',
    '..kkabbkk......',
    '.klddmmk.......',
    'kaaaabbk.......',
    'kkkkkkk........',
  ],
  extend: [
    '....................kkkkkk',
    '.................kkkmammbk',
    '...............kkmasaaabk.',
    '.............kkmmmmmmbkk..',
    '...........kkbbbmbbkkk....',
    '..........kdlddskkk.......',
    '.........ksaaamk..........',
    '........kgygammk..........',
    '.......kdrtmbbk...........',
    '......kdsaamkk............',
    '.....kdsmmkk..............',
    '....kdambk................',
    '..kkammkk.................',
    '.klsbbk...................',
    'kaabkk....................',
    'kkkk......................',
  ],
}
const lead = {
  stand: [
    '.kkkkkkk......',
    'kbbmmmaakk....',
    'kmmmmbasadk...',
    '.kkbbbbmmak...',
    '...kbbmmkkk...',
    '....kkkdldak..',
    '.....kdsaaak..',
    '.....kagyygk..',
    '....kddarrk...',
    '....klsamk....',
    '...klsamk.....',
    '...kdsmak.....',
    '...kgygrkk....',
    '..kbaakkldkk..',
    '..kbbaasldddk.',
    '..kkkkkkkkkkk.',
  ],
  coil: [
    'kkkkkkkk........',
    'kbbmmmsakk......',
    '.kbmmmmmsskkk...',
    '..kkbbbbbmmmsk..',
    '....kkkbbkkkak..',
    '.......kkkdlldk.',
    '........kdsaadk.',
    '.......kagyygrk.',
    '......kddarkkk..',
    '.....klsamk.....',
    '....klsamk......',
    '...kdsmmk.......',
    '...kgygrkk......',
    '..kbaakkldkk....',
    '..kbbaasldddk...',
    '..kkkkkkkkkkk...',
  ],
  extend: [
    'kkkkkkkk..........',
    'kbbmmmsakkkk......',
    '.kbmmmmmsssakkk...',
    '..kkbbbbbmmmmsk...',
    '....kkkkbbbkkak...',
    '........kkkdlldk..',
    '..........kdsaak..',
    '..........kagygk..',
    '..........kdrtk...',
    '..........kldak...',
    '..........klsmk...',
    '..........kdamk...',
    '..........kygrk...',
    '.........kbmakkdk.',
    '.........kbbmasddk',
    '.........kkkkkkkkk',
  ],
}
// Belt x, lean, squat, sword hand x/y, blade angle, off hand x/y,
// leading foot advance, silk pose. Relative shoulder heights follow the rib cage.
const idle = [
  [31, 2, 0, 40, 35, -45, 21, 35, 0, 0],
  [31, 2, 0, 40, 35, -45, 21, 35, 0, 1],
  [31, 2, 1, 40, 36, -44, 21, 36, 0, 2],
  [31, 2, 1, 40, 36, -44, 21, 36, 0, 3],
  [31, 2, 1, 40, 36, -44, 21, 36, 0, 4],
  [31, 2, 1, 40, 36, -45, 21, 36, 0, 5],
  [31, 2, 0, 40, 35, -46, 21, 35, 0, 6],
  [31, 2, 0, 40, 35, -46, 21, 35, 0, 7],
]
const poses = {
  idle,
  slash: [
    [30, 1, 1, 37, 34, -57, 21, 36, 0, 1],
    [29, -1, 2, 28, 28, -104, 20, 39, 0, 2],
    [28, -2, 3, 22, 25, -150, 32, 40, -1, 4],
    [34, 3, 1, 30, 24, -89, 20, 36, 2, 7],
    [42, 6, 3, 53, 34, 3, 28, 38, 14, 8],
    [43, 5, 4, 52, 39, 24, 26, 39, 14, 9],
    [40, 5, 4, 49, 42, 31, 25, 39, 13, 10],
    [36, 4, 3, 45, 41, 18, 19, 34, 8, 9],
    [33, 3, 2, 42, 39, -8, 19, 34, 4, 6],
    idle[0],
  ],
  heavy: [
    [30, 2, 2, 37, 41, -20, 21, 38, 0, 1],
    [29, 0, 3, 32, 43, 14, 21, 40, 0, 3],
    [28, -2, 2, 21, 37, 143, 31, 41, 0, 4],
    [29, -2, 1, 23, 27, -162, 36, 38, 0, 5],
    [30, -1, 0, 24, 22, -131, 39, 35, 2, 6],
    [36, 3, 1, 37, 22, -82, 23, 32, 5, 8],
    [43, 6, 4, 53, 35, 5, 27, 39, 15, 8],
    [43, 6, 5, 49, 43, 35, 26, 38, 15, 9],
    [41, 5, 5, 47, 43, 34, 24, 38, 14, 10],
    [38, 4, 4, 45, 43, 18, 21, 35, 10, 8],
    [34, 3, 2, 43, 39, -9, 20, 36, 5, 7],
    idle[0],
  ],
  hurt: [
    [29, -2, 0, 35, 32, -37, 19, 38, 0, 3],
    [28, -3, 1, 30, 36, -14, 17, 40, 0, 4],
    [29, -1, 3, 35, 41, -10, 20, 39, 0, 5],
    idle[0],
  ],
}

// Heights along the lower hem. The two silk tails follow different wavefronts.
const silk = [
  [0, -1, -2, -2, -1, 0, 1, 1, 1, 0],
  [0, -1, -1, -2, -2, -1, 0, 1, 2, 2],
  [0, 0, -1, -2, -2, -2, -1, 0, 1, 1],
  [0, 0, -1, -1, -2, -3, -2, -1, 0, 0],
  [0, 0, 0, -1, -2, -2, -3, -2, -1, -2],
  [0, -1, -1, 0, -1, -1, -2, -3, -3, -3],
  [0, -1, -1, 0, 0, -1, -1, -2, -3, -4],
  [0, -1, -2, -1, 0, 0, 0, -1, -2, -2],
  [0, 0, 1, 1, 1, 0, -1, -2, -3, -3, -3, -2, -1, 0, 1, 1, 0],
  [0, -1, -2, -3, -3, -3, -2, -1, 0, 0, 0, -1, -2, -3, -4, -5],
  [0, -1, -2, -3, -4, -4, -4, -3, -2, -1, -1, 0, 0, -1, -2],
]
function scarf(p, x, y, k) {
  const C = p.kit.coat
  const row = silk[k]
  for (let j = 0; j < (row.length - 1) * 2; j++) {
    const n = j >> 1
    const h = row[n] + (j % 2 ? (row[n + 1] - row[n]) / 2 : 0)
    const tip = (row.length - 1) * 2 - j
    const w = Math.min(4, Math.ceil(tip / 2))
    const low = y + 3 + Math.round(j * (k >= 8 ? 0.35 : 0.51) + (k >= 8 ? h * 0.8 : -h * 0.58))
    if (j < row.length + 4) {
      p.rect(x - j, low, 1, Math.min(6, row.length + 6 - j), C.k)
      p.rect(x - j, low + 1, 1, Math.min(4, row.length + 4 - j), C.v)
      if (j > 4) p.dot(x - j, low + 1, C.n)
      if (j > 8 && j < row.length + 1) p.dot(x - j, low + 2, C.j)
    }
    const top = y + Math.round(h)
    p.rect(x - j, top - 1, 1, w + 2, C.k)
    p.rect(x - j, top, 1, w, C.j)
    p.dot(x - j, top, j > 2 ? C.c : C.n)
    if (j === 3 || j === 4) p.dot(x - j, top, C.e)
    if (w >= 3) p.dot(x - j, top + 1, C.n)
    if (w >= 4 && j < 7) p.dot(x - j, top + 3, C.v)
    if (tip === 5 || tip === 6) {
      p.rect(x - j, top, 1, w, tip === 6 ? C.g : C.r)
      p.dot(x - j, top, C.y)
    }
  }
}

// A curved fuller, bright cutting edge and gilded knuckle bow.
function sabre(p, x, y, angle) {
  const a = (angle * Math.PI) / 180
  const u = Math.cos(a),
    v = Math.sin(a)
  const at = (s, t) => [Math.round(x + s * u - t * v), Math.round(y + s * v + t * u)]
  const blade = (color, ...points) =>
    p.poly(
      points.map(([s, t]) => at(s, t)),
      C[color]
    )
  const line = (color, s, t, S, T) => p.line(...at(s, t), ...at(S, T), C[color])
  blade('k', [2, -2], [13, -2], [18, -3], [21, -5], [19, -1], [16, 1], [10, 2], [2, 2])
  blade('s', [3, -1], [14, -1], [19, -3], [17, -1], [12, 1], [3, 1])
  line('d', 5, -1, 13, -1)
  line('l', 5, 1, 13, 1)
  line('W', 13, 1, 18, -2)
  line('W', 18, -2, 20, -4)
  line('W', 6, 0, 8, 0)
  blade('k', [-5, -1], [3, -1], [3, 1], [-5, 1])
  line('r', -5, 0, 3, 0)
  line('g', -5, -1, -5, 1)
  line('y', -5, -1, -5, 0)
  blade('k', [2, -5], [4, -5], [5, 2], [3, 5], [-2, 5], [-3, 3], [1, 2])
  line('r', 3, -4, 4, 1)
  line('g', 3, -3, 3, 3)
  line('y', 3, -4, 3, -2)
  line('g', 3, 3, 2, 4)
  line('y', 2, 4, -1, 4)
  p.stamp(x - 3, y - 2, glove, C)
}

function sleeve(p, x, y, u, v, width, near) {
  const len = Math.hypot(u - x, v - y) || 1
  const dx = (v - y) / len,
    dy = (x - u) / len
  const at = (t, k) => [Math.round(x + (u - x) * t + dx * k), Math.round(y + (v - y) * t + dy * k)]
  const plate = (i, j, color) => p.poly([at(0, -i), at(0, i), at(1, j), at(1, -j)], color)
  plate(width + 1, width, C.k)
  plate(width, width - 1, near ? C.m : C.b)
  if (near) {
    p.poly([at(0.15, -2), at(0.15, 1), at(0.48, 2), at(0.94, 1), at(0.96, -1), at(0.42, -2)], C.a)
    p.line(...at(0.15, -2), ...at(0.15, 1), C.m)
    p.line(...at(0.28, 0), ...at(0.97, 0), C.s)
    p.line(...at(0.28, 1), ...at(0.72, 1), C.d)
    p.line(...at(0.22, -1), ...at(0.22, 1), C.r)
    p.dot(...at(0.22, 1), C.g)
  } else p.line(...at(0.15, width - 1), ...at(0.9, width - 2), C.m)
}

function stride(p, pose) {
  const [x, , dip, , , , , , step] = pose
  const shift = x - 31
  const back = shift >= 6 ? 'extend' : shift <= -2 ? 'coil' : 'stand'
  const front = step - shift >= 2 || shift >= 6 ? 'extend' : shift <= -2 ? 'coil' : 'stand'
  const plant = (part, dx, dy, lift = 0) => {
    for (let j = 0; j < 16; j++) {
      if (j < dy) continue
      const row = Math.round(((j - dy) * 15) / (15 - dy))
      p.stamp(dx, 39 + j - lift, [part[row]], p.kit.boots)
    }
  }
  plant(hind[back], 17 + Math.max(0, shift - 10), dip)
  const lift = step >= 2 && step < 7 ? 2 : step >= 7 && step < 11 ? 1 : 0
  plant(lead[front], 31 + step - (front === 'extend' ? 6 : 0), dip, lift)
}

// The edge travels in a single 90° sweep. The warm centre splits at
// contact, followed by two cooler echoes fading toward the tip.
function arc(p, dt, heavy) {
  if (dt < -1 || dt > 2) return
  const brush = (c, points) => p.poly(points, C[c])
  if (dt === -1) {
    const x = heavy ? 35 : 27
    brush('j', [
      [x, 3],
      [x - 6, 4],
      [x - 12, 7],
      [x - 15, 10],
      [x - 7, 7],
      [x, 6],
    ])
    p.line(x, 4, x - 7, 5, C.e)
    p.line(x - 7, 5, x - 12, 7, C.c)
    if (heavy) p.line(17, 8, 12, 12, C.g)
  } else if (dt === 0) {
    brush('j', [
      [38, 4],
      [48, 5],
      [56, 7],
      [62, 10],
      [68, 15],
      [72, 22],
      [74, 30],
      [70, 33],
      [65, 26],
      [61, 19],
      [56, 12],
      [51, 9],
    ])
    brush('c', [
      [43, 5],
      [55, 7],
      [62, 10],
      [67, 14],
      [71, 20],
      [74, 30],
      [70, 33],
      [67, 26],
      [62, 17],
      [57, 12],
      [51, 8],
    ])
    brush('e', [
      [53, 7],
      [62, 10],
      [67, 14],
      [71, 20],
      [74, 31],
      [71, 31],
      [67, 21],
      [61, 13],
    ])
    brush('Q', [
      [57, 8],
      [65, 12],
      [70, 18],
      [73, 24],
      [74, 31],
      [72, 31],
      [69, 21],
      [64, 14],
    ])
    p.line(53, 11, 57, 15, C.c)
    p.line(59, 17, 61, 20, C.j)
    p.line(64, 25, 66, 31, C.e)
    if (heavy) {
      p.line(53, 4, 62, 7, C.r)
      p.line(63, 8, 70, 14, C.g)
      p.line(71, 16, 75, 24, C.y)
      p.line(57, 15, 62, 23, C.y)
      p.line(62, 24, 62, 25, C.g)
    }
  } else if (dt === 1) {
    brush('n', [
      [68, 16],
      [71, 19],
      [74, 26],
      [74, 38],
      [71, 42],
      [71, 27],
    ])
    brush('e', [
      [73, 23],
      [74, 27],
      [74, 37],
      [72, 43],
      [71, 39],
      [73, 30],
    ])
    p.line(68, 30, 68, 37, C.j)
    p.line(65, 23, 67, 27, C.c)
    if (heavy) {
      brush('c', [
        [72, 37],
        [69, 45],
        [61, 54],
        [62, 49],
        [68, 41],
      ])
      p.line(75, 32, 74, 41, C.y)
      p.line(73, 43, 69, 49, C.g)
    } else
      brush('c', [
        [71, 41],
        [74, 37],
        [72, 44],
        [69, 48],
      ])
    p.line(70, 32, 76, 28, C.W)
    p.line(72, 31, 76, 34, C.y)
  } else {
    if (heavy) {
      p.line(65, 52, 69, 47, C.c)
      p.line(69, 45, 71, 40, C.j)
      p.line(71, 49, 73, 46, C.r)
    } else {
      p.line(72, 40, 73, 37, C.c)
      p.line(70, 45, 71, 43, C.j)
    }
  }
}

export function draw(p, clip, i) {
  const pose = poses[clip][i]
  const [x, lean, dip, X, Y, angle, F, G, , silkFrame] = pose
  if (clip === 'slash' || clip === 'heavy') arc(p, clip === 'heavy' ? i - 6 : i - 4, clip === 'heavy')
  const y = 40 + dip,
    s = x + lean,
    t = y - 10
  const rush = lean >= 4
  const back = lean < 0
  scarf(p, s - 6, t - 1, silkFrame)
  stride(p, pose)
  const elbowX = F < s ? Math.round((F + s) / 2) - 1 : s + 5
  const elbowY = F < s ? G + 2 : G + 1
  sleeve(p, s, t + 2, elbowX, elbowY, 2, false)
  sleeve(p, elbowX, elbowY, F, G, 2, false)
  p.stamp(F - 3, G - 2, glove, C)
  p.stamp(x - 9, y - 1, tassets, p.kit.body)
  p.stamp(x - 7 + (rush ? 1 : 0), t - 1, rush ? leaningJacket : jacket, p.kit.body)
  p.kit.pack(x - 9, y + 2)
  const H = s - (rush || back ? 1 : 0)
  p.stamp(H - 9, t - 17, rush ? dive : helm, p.kit.helm)
  p.kit.crown(H, t - 17)
  if (clip === 'hurt' && i < 2) {
    p.line(H + 2, t - 8, H + 7, t - 9, C.k)
    p.line(H + 4, t - 8, H + 6, t - 9, C.y)
  }
  const flat = rush || silkFrame === 8
  p.stamp(H - (flat ? 15 : 13), t - (flat ? 12 : 15), flat ? flyingWing : wing, C)
  p.stamp(s - 9, t - 3, collar, p.kit.coat)
  p.kit.offhand(F, G)
  const lifting = Y < t
  const A = s - (lifting ? 3 : rush ? 4 : 5),
    B = t + 2
  const E = lifting ? Math.min(A - 3, X - 3) : Math.round(A + (X - A) * 0.26)
  const J = lifting ? Math.round((B + Y) / 2) + 3 : rush ? Y + 1 : Y + 2
  sleeve(p, A, B, E, J, 2, false)
  sleeve(p, E, J, X, Y, 2, true)
  p.stamp(A - 5, B - 3, shoulder, p.kit.body)
  p.kit.spikes(A, B)
  const swapped = p.kit.weapon(X, Y, (angle * Math.PI) / 180)
  if (!swapped) sabre(p, X, Y, angle)
  else p.stamp(X - 3, Y - 2, glove, C)
  p.kit.ring(X, Y)
  if (!swapped && clip === 'idle' && i >= 4 && i <= 6) {
    const dx = i === 6 ? 11 : i === 5 ? 9 : 7
    p.dot(X + dx, Y - dx, C.W)
    p.dot(X + dx - 1, Y - dx, C.W)
    if (i === 5) {
      p.line(X + dx - 1, Y - dx, X + dx + 2, Y - dx, C.W)
      p.line(X + dx, Y - dx - 2, X + dx, Y - dx + 1, C.Q)
    }
  }
}

export { C as palette }
