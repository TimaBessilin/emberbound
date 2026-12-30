// Each pose is a small stack of hand-inked plates.
// Coordinates are native wagon pixels. The front hand holds the iron with
// tongs while the far arm carries the weight of the sledge.
const ink = {
  k: '#110e1c',
  v: '#251a2f',
  b: '#3f3750',
  a: '#595876',
  s: '#8393ad',
  l: '#bbd4e4',
  w: '#ecf4f4',
  W: '#fffde7',
  c: '#64f5e6',
  d: '#48212a',
  t: '#743029',
  u: '#9f4827',
  o: '#d07335',
  y: '#ffbc45',
  Y: '#fff398',
  M: '#561c27',
  m: '#982621',
  r: '#c63b1d',
  R: '#ef5c1f',
  f: '#ff9230',
  h: '#b25137',
  n: '#e4844f',
  p: '#ffb971',
  P: '#ffdb97',
  T: '#aa745b',
  C: '#dfac79',
  L: '#ffe1aa',
}

const hair = [
  '....kkkkkk...........',
  '..kkfyfRRrkk.........',
  '.kyfffRrRrrmk........',
  'kfffRrmmRRrmk........',
  'kfRRrmMMrrmk.kk......',
  'kRrmMkyYyyykkffkk....',
  '.kmmkyoofRRfffRffk...',
  '..kkourRrRffRrrRffk..',
  '..kyRmrrmmrrmhhhrRrk.',
  '.kffrmrmhMMhnppppnmk.',
  '.kfRrrmhnnnppPPPPpnk.',
  '.kRrmmnhmmnnpppnpmmk.',
  '.krrmMnhfRrrMmnMrrrk.',
  '..kmhhnhhMMMMhnpMMdk.',
  '..knpnhhnpWWkkPpWkknk.',
  '..kphnnhnnpphPYPPppnk.',
  '..khnhhmmffRnhppphnk.',
  '...kyYrmmfrrmmhhhhRfRk.',
  '...kyomrfRrmMMrrmmrRfk',
  '....kMrrrmMkdddkMrrmk',
  '....kmRrmMdmrrrmkmmMk',
  '....kmrrmmmrRffRrmkk.',
  '.....kmrRfrrmrrRmMk..',
]

// The ends of the beard trail the head by a beat.
const beard = [
  'kmrrfRrmrrrRmMk',
  '.kMrRrrMrrmrrmk',
  '.kMrrmrrRrMrmMk',
  '..kMmrmRRrmrMk.',
  '...kmmryyrmmk..',
  '....kMoYyoMk...',
  '......krmk.....',
  '.......kk......',
]
const shirt = [
  '......kkkkkkkkkkkkkk...',
  '....kkLLokkCCCCttdLLkk.',
  '...kPWWyukdLLCokudLLLk.',
  '..kLWWLytkkLLCukudCLLCk',
  '.kCWWLTyfoktCktookCLTCk',
  '.kLLLTtyuukktkyoookCCkk',
  '.kLLCTtyoouuoouuuukTkk.',
  'kTLTCktYyuuuuuuuuutk...',
  'kCCCTkoyuttttttttutk...',
  'ktCTCkouttttuuuuttuk...',
  'ktttkoottttuuuuttttk...',
  'kCkkooutttuuuttttttk...',
  '.kkyouttttttttutuotk...',
  '.kyottttttttuutttttk...',
  '..kkkkkkkkkkkkkkkkkk...',
]
const apron = [
  '..kkkkkkkkkkkkkkkkkk..',
  '.kootddddddddkYyyykkk.',
  '.kutduudduddkyYddyytk.',
  '.kdtddddddddkytYdyttk.',
  '.kkkkkkkkkkkkoyyyokk..',
  '.koyuttttttttuuttuk...',
  '.kyoouuttttttttuutk...',
  'kfooutuuttuuutttutuk..',
  'kyoottuuutttuuttuuuk..',
  'kottttuuuuttttttuook..',
  'koouuuuuuuuuttuooyyk..',
  'kttuuuuuutooyyootttk..',
  '.kkkttuuuuuuttddkkk...',
  '....kkkkkkkkkkkk......',
]
const boot = [
  '.kkkkkkk....',
  'koyyyook....',
  'koutttuk....',
  'kttdduukk...',
  'kdddttooYkk.',
  'koottdttoork',
  'kutddddttttk',
  'kvvkkkkvvvvk',
  'kkk....kkkkk',
]
const sleeve = [
  '....kkkkkk...',
  '..kkLWWWWLkk.',
  '.kPWWWWLLLCCk',
  'kLWWLLCCLCTTk',
  'kWLCLLTCCTTtk',
  'kLCLTTCtkttk.',
  'kTLWWWWWLkk..',
  'kWWWWLLLCCk..',
  'kCLLLLCCCTk..',
  '.kCCTTTTTk...',
  '..kkkkkkk....',
]
// The near deltoid sits above a rolled linen cuff. The bottom row of
// the biceps moves independently with the elbow, keeping the grip fixed.
const shoulder = [
  '.......kkkkkkkk...',
  '.....kkPPppppnnkk.',
  '....kPpppnnnnnnnhk',
  '...kPppnnnnnhhnnhk',
  '..kPppnnnnnhhtthhk',
  '.kPppnnnnhhhnnthk.',
  '.kpnnnnhhnnnpnthk.',
  'kpnnhhnnnpppnhthk.',
  'knnhnnnppppnnttk..',
  'khhhnnppppnnhtk...',
  'kthhhhnnnnhhtk....',
  '.ktttthhhhtdk.....',
  '..kkddtttdkk......',
  '....kkkkkk........',
]
const cuff = [
  '......kkkkkkkkk..',
  '....kkLLWWWWLLCk.',
  '..kkLWWLLCCCCCTk.',
  '.kLWLLCCTTTCCTkk.',
  'kLLLCTTCCLLLkk...',
  'kCCTCWWWWLkk.....',
  'kTLWWLCCkk.......',
  '.kCLCTkk.........',
  '..kkkk...........',
]
const bracer = [
  '..kkk...',
  '.koyyk..',
  '.kyuuk..',
  'kouttk..',
  'kuudtk..',
  'ktddtk..',
  'ktddtk..',
  '.kddtk..',
  '.ktduk..',
  '..kook..',
  '...kk...',
]
const glove = [
  '...kkkkk.',
  '.kkoyyook',
  'koootttuk',
  'kuyotuuuk',
  'ktuotttuk',
  'kdtuuutk.',
  '.kkddkk..',
  '...kk....',
]
const mallet = [
  '.kkkkkkkkk.',
  'kWWwwllslak',
  'kllssaaabbk',
  'kssabbbbbvk',
  '.klbbyybvk.',
  '.ksbyYYyvk.',
  '.kabykyybk.',
  '.kabboybbk.',
  '.ksabbbbvk.',
  'klsaaaabvvk',
  'kwwllsssaak',
  'kLLLCCCssbk',
  '.kkkkkkkkk.',
]

// Ribcage x/y, head x/y, beard drag, hammer hand x/y, head x/y,
// far elbow x/y. The hammer face lands on the same pixel in both clips.
// prettier-ignore
const keys = {
  idle: [
    [  0,  0,  0,  0,  0,123, 65,129, 54,118, 73],
    [  0,  0,  0,  0,  1,123, 65,130, 54,118, 73],
    [  0, -1,  0, -1,  0,123, 64,129, 53,118, 72],
    [  0, -1,  0, -1,  0,123, 63,129, 52,118, 72],
    [  0, -1, -1, -1, -1,123, 63,128, 52,118, 72],
    [  0, -1,  0, -1, -1,123, 64,128, 53,118, 72],
    [  0,  0,  0,  0, -1,123, 64,129, 53,118, 73],
    [  0,  0,  0,  0,  0,123, 65,129, 53,118, 73],
  ],
  work: [
    [  0,  0,  0,  0,  0,123, 64,129, 53,118, 72],
    [ -1, -1, -1, -1,  1,122, 59,125, 47,119, 69],
    [ -2, -2, -2, -2,  1,118, 54,113, 43,119, 65],
    [ -2, -2, -1, -2,  0,121, 54,124, 42,119, 66],
    [  0,  0,  0,  0, -1,126, 60,133, 50,120, 69],
    [  1,  2,  1,  2, -1,124, 72,134, 72,118, 78],
    [  1,  3,  1,  3,  1,125, 70,136, 68,119, 77],
    [  1,  2,  0,  2,  1,125, 67,136, 62,119, 75],
    [  1,  1,  0,  1,  1,124, 65,134, 58,119, 74],
    [  0,  1,  0,  1,  0,124, 67,135, 62,118, 75],
    [  0,  0,  0,  0,  0,123, 66,133, 59,118, 74],
    [  0,  0,  0,  0,  0,123, 65,131, 56,118, 73],
  ],
  heavy: [
    [  0,  1,  0,  1,  0,123, 65,131, 56,118, 74],
    [ -1,  2, -1,  2,  1,124, 68,134, 61,118, 75],
    [ -2,  0, -2,  0,  1,122, 61,125, 49,119, 71],
    [ -3, -2, -3, -2,  2,117, 54,114, 42,117, 64],
    [ -3, -3, -4, -3,  1,106, 46, 96, 38,112, 58],
    [ -3, -3, -4, -4,  0,101, 45, 89, 39,110, 57],
    [ -2, -3, -2, -3, -1,114, 49,111, 37,115, 59],
    [  0, -1,  0, -1, -2,126, 58,133, 48,119, 68],
    [  2,  3,  1,  3, -2,124, 72,134, 72,118, 79],
    [  2,  4,  1,  4,  1,125, 71,136, 69,119, 78],
    [  1,  2,  0,  2,  2,126, 67,137, 62,120, 75],
    [  1,  1,  0,  1,  2,125, 64,134, 56,119, 73],
    [  1,  2,  0,  2,  1,124, 66,134, 59,119, 74],
    [  0,  2,  0,  1,  1,124, 68,135, 62,118, 76],
    [  0,  1,  0,  1,  0,123, 67,134, 61,118, 75],
    [  0,  0,  0,  0, -1,123, 65,130, 55,118, 74],
  ],
  finish: [
    [  0,  0,  0,  0,  0,123, 64,128, 53,119, 73],
    [ -1, -1, -1, -1,  1,121, 61,122, 49,118, 71],
    [ -1, -1, -1, -2,  1,112, 51,106, 40,114, 62],
    [ -2, -2, -2, -3,  0,102, 50, 88, 46,112, 62],
    [ -2, -2, -2, -4,  0,102, 61, 86, 63,111, 68],
    [ -2, -1, -2, -3, -1,102, 62, 86, 64,111, 69],
    [ -1,  0, -1, -1, -1,103, 63, 87, 65,112, 69],
    [ -1, -1, -1, -2,  0,104, 51, 89, 46,113, 63],
    [  0, -1,  0, -1,  0,117, 56,115, 44,118, 65],
    [  0,  0,  0,  0,  1,123, 64,129, 54,118, 73],
  ],
}

// Rasterize to runs on the native grid. No rotated Canvas rectangles or
// subpixel outlines, even on the two fastest downswing frames.
function plate(clip, i) {
  const pixels = new Map()
  const dot = (x, y, ch) => {
    if (ch && ch !== '.') pixels.set(256 * y + x, ink[ch])
  }
  function stamp(x, y, rows) {
    rows.forEach((row, v) => {
      for (let u = 0; u < row.length; u++) dot(x + u, y + v, row[u])
    })
  }
  function line(x, y, X, Y, ch, r = 0) {
    const n = Math.max(1, Math.abs(X - x), Math.abs(Y - y))
    for (let j = 0; j <= n; j++) {
      const u = x + Math.round((j * (X - x)) / n),
        v = y + Math.round((j * (Y - y)) / n)
      for (let a = -r; a <= r; a++)
        for (let b = -r; b <= r; b++) if (a * a + b * b <= r * (r + 1)) dot(u + a, v + b, ch)
    }
  }
  const [x, y, h, q, p, wx, wy, mx, my, ex, ey] = keys[clip][i]
  const checking = clip === 'finish'
  const release = checking ? [0, 2, 4, 6, 7, 7, 6, 4, 2, 0][i] : 0
  const bend = Math.round(x / 2)
  const blink =
    (clip === 'idle' && i === 5) || ((clip === 'work' || clip === 'heavy') && mx === 134 && my === 72)

  // Keep the far arm behind the beard. The mallet recoils on the first frame after contact.
  function sledge() {
    const len = Math.hypot(mx - wx, my - wy)
    const u = (mx - wx) / len,
      v = (my - wy) / len
    const X = wx - Math.round(5 * u),
      Y = wy - Math.round(5 * v)
    line(X, Y, mx, my, 'k', 2)
    line(X, Y, mx, my, 'u', 1)
    line(X + Math.round(v), Y - Math.round(u), mx, my, 'y')
    stamp(wx - 4, wy - 3, glove)
    for (let j = -9; j <= 9; j++)
      for (let k = -9; k <= 9; k++) {
        const row = mallet[6 + Math.round(j * u - k * v)]
        if (row) dot(mx + k, my + j, row[5 + Math.round(k * u + j * v)])
      }
  }
  for (const [size, color] of [
    [5, 'k'],
    [4, 'h'],
    [3, 'n'],
  ]) {
    line(109 + x, 71 + y, ex, ey, color, size + 1)
    line(ex, ey, wx, wy, color, size)
  }
  line(ex + 1, ey - 1, wx + 1, wy - 1, 'p', 1)
  line(ex + 2, ey - 1, wx + 2, wy - 1, 'P')
  line(111 + x, 69 + y, ex - 1, ey - 2, 'p', 2)
  line(111 + x, 68 + y, ex - 1, ey - 3, 'P')
  line(ex, ey + 2, ex + 2, ey + 1, 'h')
  stamp(106 + x, 66 + y, sleeve)
  sledge()

  // Grounded boots, split apron and tool loop.
  line(96 + bend, 89, 94, 98, 'k', 4)
  line(96 + bend, 89, 94, 98, 'b', 3)
  line(107 + bend, 89, 110, 98, 'k', 4)
  line(107 + bend, 89, 110, 98, 'v', 3)
  stamp(105, 95, boot)
  stamp(90, 95, boot)
  line(93 + x, 72 + y, 109 + x, 73 + y, 'k', 8)
  line(93 + x, 72 + y, 109 + x, 73 + y, 'u', 7)
  line(92 + x, 76 + y, 108 + x, 75 + y, 't', 6)
  stamp(90 + x, 68 + y, shirt)
  line(95 + x, 67 + y, 102 + x, 78 + y, 'k', 3)
  line(95 + x, 67 + y, 102 + x, 78 + y, 't', 2)
  line(95 + x, 66 + y, 102 + x, 77 + y, 'o')
  line(89 + bend, 85, 96 + bend, 89, 'k', 4)
  line(89 + bend, 85, 96 + bend, 89, 't', 3)
  stamp(98 + x, 71 + y, ['koyyok','koctyk','koyyok','kttttk'])
  stamp(90 + bend, 82 + Math.round(y / 2), apron)
  stamp(102 + bend, 84 + Math.round(y / 2), ['kYYYyk', 'kyooyk', 'kouYok', 'ktyyok', 'kdddtk'])
  stamp(89 + bend, 83 + Math.round(y / 2), [
    '....kkk..',
    '...kslk..',
    '...ksak.k',
    '..kokkkyk',
    '..kyykkok',
    'kkoottkk.',
    'kytutuck.',
    'kYyoookk.',
    'kottutk..',
    'koutttk..',
    'ktttdk...',
    '.kkkk....',
  ])
  // Pins of the topknot, eyebrow and first beard plait move with the head.
  const X = 96 + h,
    Y = 50 + q
  stamp(X, Y, hair)
  if (blink) {
    line(X + 10, Y + 14, X + 13, Y + 14, 'd')
    line(X + 15, Y + 14, X + 17, Y + 14, 'd')
    line(X + 10, Y + 15, X + 13, Y + 15, 'p')
  }
  if (checking && release > 3) {
    line(X + 10, Y + 12, X + 13, Y + 12, 'p')
    line(X + 10, Y + 11, X + 13, Y + 11, 'm')
    line(X + 11, Y + 13, X + 12, Y + 13, 'W')
    line(X + 12, Y + 20, X + 15, Y + 20, 'L')
  }
  beard.forEach((row, j) => stamp(X + 5 + Math.round((p * j) / 7), Y + 22 + j, [row]))

  // Near sleeve, bent elbow, knuckle and two jaws around the hot iron.
  const elbow = 89 + x,
    arm = 80 + Math.round(y / 2)
  const grip = 106 - Math.floor(release / 2)
  const gy = 80 + Math.round(y / 3) + Math.round(release / 2)
  const tip = 125 - release * 2,
    ty = 80 + Math.floor(release / 2)
  line(elbow + 3, 72 + y, elbow, arm, 'k', 6)
  line(elbow + 3, 72 + y, elbow, arm, 'h', 5)
  line(elbow + 4, 73 + y, elbow + 1, arm - 1, 'n', 4)
  stamp(86 + x, 63 + y, shoulder)
  stamp(84 + x, 62 + y, cuff)
  // Brachioradialis narrows into the band around the wrist.
  const flex = elbow + 5
  line(elbow, arm, flex, arm - 1, 'k', 5)
  line(flex, arm - 1, grip - 3, gy, 'k', 5)
  line(elbow, arm, flex, arm - 1, 'h', 4)
  line(flex, arm - 1, grip - 3, gy, 'h', 4)
  line(elbow - 1, arm - 1, flex, arm - 2, 'n', 3)
  line(flex, arm - 2, grip - 4, gy - 1, 'n', 3)
  line(elbow, arm - 3, flex, arm - 4, 'p', 1)
  line(flex, arm - 4, grip - 5, gy - 2, 'p', 1)
  line(elbow + 1, arm - 4, flex + 1, arm - 5, 'P')
  line(elbow, arm + 3, flex + 2, arm + 1, 'h')
  line(elbow + 4, arm + 4, flex + 4, arm + 1, 't')
  line(elbow - 4, arm, elbow - 2, arm - 2, 'p')
  line(elbow - 4, arm + 2, elbow - 2, arm + 4, 't')
  line(elbow - 1, arm + 4, flex, arm + 3, 't')
  line(elbow + 2, arm + 2, flex + 1, arm, 'h')
  line(flex, arm - 1, flex + 3, arm - 2, 'p')
  line(elbow + 1, arm - 7, elbow + 5, arm - 7, 't')
  line(elbow + 6, arm - 7, elbow + 9, arm - 9, 'h')
  stamp(grip - 9, gy - 5, bracer)
  line(grip - 3, gy - 2, tip - 2, ty + 1, 'k', 1)
  line(grip - 3, gy + 2, tip - 2, ty - 1, 'k', 1)
  line(grip - 3, gy - 2, tip - 2, ty + 1, 'l')
  line(grip - 3, gy + 2, tip - 2, ty - 1, 's')
  stamp(grip - 5, gy - 3, glove)
  stamp(tip - 5, ty - 2, ['..kkkk', '.kaslk', 'ksYbkk', '.kaask', '..kkkk'])

  const runs = []
  for (const pos of [...pixels.keys()].sort((a, b) => a - b)) {
    const color = pixels.get(pos),
      x = pos % 256,
      y = pos >> 8
    const last = runs[runs.length - 1]
    if (last && last[0] + last[2] === x && last[1] === y && last[3] === color) last[2]++
    else runs.push([x, y, 1, color])
  }
  return runs
}

const poses = new Map()
export function drawSmith(c, { clip = 'idle', i = 0 } = {}) {
  const key = clip + '/' + i
  if (!poses.has(key)) poses.set(key, plate(clip, i))
  for (const [x, y, n, color] of poses.get(key)) {
    c.fillStyle = color
    c.fillRect(x, y, n, 1)
  }
}
