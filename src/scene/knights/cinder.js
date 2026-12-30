// Cinder, a hearth knight. The hot rim is always on the sword side.
// Cool iron, fluted steel, leather, brass, garnet, pure flame.
const ink = {
  k: '#120f1d',
  v: '#251f35',
  b: '#3e3756',
  a: '#555571',
  s: '#7885a3',
  l: '#afc1d6',
  w: '#ede6dc',
  W: '#fffee9',
  d: '#47222b',
  t: '#8e4526',
  o: '#c77633',
  y: '#ffba49',
  Y: '#fff79b',
  p: '#52162d',
  m: '#841937',
  r: '#bb2030',
  R: '#ea3930',
  h: '#ff8141',
  g: '#ff5622',
  f: '#ff952c',
  F: '#ffe668',
}

const helm = [
  '......kkkkkkk......',
  '....kkbssllwwkk....',
  '...kassllwwWWwwk...',
  '..kasslwwWWwwlllk..',
  '.kbsslwWwwlllssssk.',
  '.kassllllssaaawWWkk',
  'kbsllsaabkklwWWWWwk',
  'kbasabkkklWwwwlllsk',
  'kbabkkyoksakkkyYykk',
  'kbbbkYykkvkkkkkkkkk',
  '.kvbkookbllsllwwWWk',
  '.kvbkkkaslWlkwlklWk',
  '..kvbbkasllskllkswk',
  '..kkvbkaslsakasksyk',
  '....kkkbasasslllok.',
  '......kkbbaslllsk..',
  '........kkkbbakk...',
  '...........kkk.....',
]

const crest = ['....kk....', '...kyok...', '..koyyok..', '.koyYYyok.', 'koyyoooyok', 'ktookkkotk']
const plume = [
  '.......kkkkkkkkk........',
  '.....kkhhRRRrRRhkk......',
  '...kkhRRRrrRhhRRRRk.....',
  '..kRRrrrhhhhRRrrRRRk....',
  '.krmrRRRrrRrrrmmprRrk...',
  '.kmrRrrmmppmmmmmkpmrk...',
  'krRRrmmpkkkrmmpppkmmk...',
  'kRmmpkkkrmmpkkkk.kppk...',
  'kmpkkkkrRmmpkk...kook...',
  'kpkkrRrmmppkk...koYyok..',
  'kkkmmppkk......ktoyoytk.',
  '..kppkk........kkkkkkkk.',
]
const mantle = [
  '..............kkkkkkkkkk...',
  '..........kkkkRhhRRRrmmk...',
  '.......kkkRRRRrrrrrmmmmmk..',
  '.....kkRhhrrrmmmmpppprrmk..',
  '....krRRrrmmpprrrrRRRRrrmk.',
  '...kRrrmmmrrRRRRrrrmmmmmpk.',
  '...krmmrrRRRrrrrmmpppmmppk.',
  '..krmrRRrrrrrmmmpppppmppkk.',
  '..kmRRrrrmmmmmpppmmppppkk..',
  '.krrrmmmpppprrrrmmmpkpk....',
  '.krmmppkkkrrRrrrmppkk......',
  'krmpkkkkrrRrrrmppkk........',
  'kmk..kkrRrrmmppkk..........',
  'kk..krrmmmppkk.............',
  '....kppkkk.................',
  '....kk.....................',
]
const cuirass = [
  '.....kkkkkkkkk....',
  '...kkrRRRrrrrrkk..',
  '..krRhhrrrrmRRhrk.',
  '.kprrrmmmrrmmrrpk.',
  '.kmmppppppmmpppk..',
  '.kkblsaabbyoykbsk.',
  'kvasllssskyYkslWk.',
  'kvbssassskysllswk.',
  'kkbassaabkossask..',
  '.kvbbaaaslsalbk...',
  '.kkvbbbaslyyak....',
  '.kdtdddkoYyokdk...',
  '.kttttoyykyYotk...',
  '.kdkdddkoyookdk...',
  'kkbbvbbkrrrkkbsk..',
  'kbassllkmRrkyokkk.',
  'kkvbabkmrhrmktkk..',
  '..kkkkkmrrrmkk....',
  '......kpppmk......',
  '......kk..k.......',
]
const pauldron = [
  '...kkkkkk...',
  '..ksllwwlk..',
  '.kslwwWWllk.',
  'kbsllwwlssk.',
  'kassllssabk.',
  'kboolssaook.',
  'kyyyoooooyk.',
  '.kooyyyyok..',
  '..kkkkkkk...',
]
const fist = ['.kkkkk.', 'kllwwlk', 'klskalk', 'ksbkssk', '.kabak.', '..kkk..']
const knee = ['.kkkkk.', 'kbslwlk', 'kasllsk', 'kbbask.', '.kkkk..']
const boot = [
  '.kkkkk....',
  '.ksllsk...',
  'kbsalskk..',
  'kasbkswwk.',
  'kbbasslllk',
  'kvdvbbbaak',
  'kkkkkkkkkk',
]
const guard = [
  '....kkkkk....',
  '..kkYYyyokk..',
  'kkyyoooooyykk',
  'kookkkkkkkoyk',
  'kokabbfybbkyk',
  'kYkabyFfbbkok',
  'kykbfyYffbkok',
  'ktkrfYWYgbktk',
  '.kokgYFfrkyk.',
  '.kykbgrrbkyk.',
  '..kokbbbkok..',
  '...kykkkyk...',
  '....kyook....',
  '.....kyk.....',
  '......k......',
]

// Hips, lean, dip, back & front boot, step, shield, fist, blade vector, wind.
// prettier-ignore
const keys = {
  idle: [
    [32,44, 0, 0,20,39,0, 0, 0,40,40,13,-15, 0],
    [32,44, 0, 0,20,39,0, 0, 0,40,40,13,-15, 1],
    [32,43, 0, 0,20,39,0, 0, 0,40,39,13,-15, 2],
    [32,43, 0, 0,20,39,0, 0, 0,40,39,13,-16, 1],
    [32,43, 0, 0,20,39,0, 0, 0,40,39,13,-16, 0],
    [32,43, 0, 0,20,39,0, 0, 0,40,39,13,-15,-1],
    [32,44, 0, 0,20,39,0, 0, 0,40,40,13,-15,-2],
    [32,44, 0, 0,20,39,0, 0, 0,40,40,13,-15,-1],
  ],
  slash: [
    [31,44,-1,0,20,39,0, 1, 0,40,38,11,-16, 1],
    [29,45,-2,1,20,39,0, 3,-2,40,35, 4,-19, 1],
    [28,46,-2,1,20,39,1, 4,-1,41,32, 1,-20, 0],
    [34,44, 2,0,21,43,4, 0,-1,48,31,10,-18, 2],
    [41,44, 4,2,23,49,0,-6, 0,54,37,20,  0, 3],
    [42,45, 4,2,25,49,0,-6, 0,54,40,18,  8, 3],
    [41,46, 4,1,27,49,0,-5, 1,51,43,16, 11, 2],
    [38,45, 3,0,25,46,1,-3, 0,48,43,18,  5,-1],
    [35,44, 1,0,22,42,2,-1, 0,44,42,19, -4,-2],
    [33,44, 0,0,20,39,0, 0, 0,42,41,15,-12,-1],
  ],
  heavy: [
    [31,45,-1, 0,20,39,0, 0, 0,40,39,11,-16, 0],
    [29,46,-2, 1,20,39,0, 2, 0,40,35, 7,-18, 1],
    [28,44,-3,-1,20,38,1, 4,-1,41,30, 0,-20, 0],
    [28,43,-3,-1,20,37,3, 4,-1,39,24,-7,-19,-2],
    [29,42,-2,-1,20,39,4, 4,-2,39,22,-10,-17,-2],
    [35,41, 1, 0,21,44,6, 1,-1,48,22, 8,-19, 1],
    [42,45, 4, 2,25,50,0,-5, 0,55,38,19,  5, 3],
    [43,47, 5, 2,29,50,0,-6, 1,54,43,17, 11, 4],
    [42,47, 4, 2,30,50,0,-5, 1,52,43,16, 11, 2],
    [39,46, 3, 1,27,47,1,-3, 1,49,43,18,  8,-1],
    [35,45, 1, 0,23,43,2,-1, 0,45,42,19, -3,-2],
    [33,44, 0, 0,20,39,0, 0, 0,42,41,16,-11,-1],
  ],
  hurt: [
    [28,45,-3, 1,20,39,0, 4,-4,36,39,12,-15, 0],
    [26,46,-4,-1,18,38,1, 6,-4,34,42,17, -9,-2],
    [29,46,-2, 1,18,37,0, 5,-1,37,43,18, -6, 1],
    [31,45,-1, 0,21,39,0, 2, 0,39,42,15,-12, 2],
  ],
}

// The edge of the cloth lags the shoulder by a fold.
function flutter(p, rows, x, y, wind) {
  rows.forEach((row, v) => {
    for (let u = 0; u < row.length; u++) {
      const color = (rows === mantle ? p.kit.coat : ink)[row[u]]
      if (!color) continue
      const fall = Math.max(0, 17 - u) / 17
      p.dot(x + u, y + v - Math.round(wind * fall), color)
    }
  })
}

function band(p, x, y, X, Y, r, swatch) {
  for (let u = -r; u <= r; u++)
    for (let v = -r; v <= r; v++)
      if (Math.abs(u) + Math.abs(v) <= r + 1) p.line(x + u, y + v, X + u, Y + v, ink[swatch])
}

function greave(p, x, y, shoe, step, front) {
  const kx = Math.round((shoe + x) / 2) + (front ? 3 : 1),
    ky = 47 - step
  band(p, x, y, kx, ky, 3, 'k')
  band(p, kx, ky, shoe, 51 - step, 3, 'k')
  band(p, x, y, kx, ky, 2, 'b')
  band(p, kx, ky, shoe, 51 - step, 2, 'a')
  p.line(kx, ky - 1, shoe, 49 - step, ink.l)
  p.line(kx + 1, ky, shoe + 1, 50 - step, ink.s)
  p.stamp(shoe - 3, 48 - step, boot, p.kit.boots)
  p.stamp(kx - 3, ky - 2, knee, p.kit.boots)
  p.kit.buckle(shoe, 50 - step)
}

function emberblade(p, x, y, dx, dy, i) {
  const along = (t, s = 0) => [x + Math.round((dx * t + dy * s) / 20), y + Math.round((dy * t - dx * s) / 20)]
  const bar = (a, b, s, t, swatch) => p.line(...along(a, s), ...along(b, t), ink[swatch])
  // Vivid center and a darker edge toward the ground.
  band(p, ...along(-4), ...along(16), 2, 'k')
  band(p, ...along(17), ...along(19), 1, 'k')
  band(p, ...along(5), ...along(17), 1, 'g')
  bar(16, 18, 1, 1, 'f')
  bar(16, 20, 0, 0, 'g')
  bar(6, 18, -1, -1, 'f')
  bar(5, 17, 1, 1, 'F')
  bar(5, 18, 0, 0, 'W')
  bar(6, 11, 2, 2, 'f')
  bar(11, 13, 2, 2, 'y')
  bar(8, 9, 2, 3, i % 3 === 0 ? 'g' : 'h')
  bar(15, 16, 2, 2, 'f')
  const ember = [12, 13, 14, 17, 15, 13, 11, 10][i % 8]
  p.dot(...along(ember, 3), ink.F)
  if (i % 3 === 0) p.dot(...along(ember - 2, 5), ink.g)
  band(p, ...along(4, -4), ...along(4, 4), 1, 'k')
  bar(4, 4, -4, 4, 'y')
  bar(5, 6, -4, -5, 'o')
  bar(5, 6, 4, 5, 'Y')
  bar(5, 5, 0, 2, 'Y')
  bar(-4, -3, 0, 0, 'o')
  p.dot(...along(4), ink.d)
  p.dot(...along(-4, 1), ink.y)
}

function streak(p, clip, i) {
  const arc = (points, c) => {
    for (let j = 1; j < points.length; j++) p.line(...points[j - 1], ...points[j], ink[c])
  }
  if (clip === 'heavy' && i === 5) {
    arc(
      [
        [29, 5],
        [38, 3],
        [52, 2],
        [57, 3],
      ],
      'o'
    )
    arc(
      [
        [32, 6],
        [47, 4],
        [54, 5],
      ],
      'f'
    )
  }
  const age = i - (clip === 'heavy' ? 6 : 4)
  if (clip !== 'slash' && clip !== 'heavy') return
  const high = clip === 'heavy'
  if (age === 0) {
    if (high) {
      arc(
        [
          [43, 5],
          [52, 7],
          [60, 11],
          [65, 15],
          [69, 20],
        ],
        'g'
      )
      arc(
        [
          [51, 8],
          [58, 11],
          [64, 16],
          [67, 20],
          [70, 25],
        ],
        'F'
      )
    }
    arc(
      [
        [54, 13],
        [60, 16],
        [65, 20],
        [69, 25],
        [72, 31],
        [73, 36],
      ],
      'f'
    )
    arc(
      [
        [61, 18],
        [66, 23],
        [69, 28],
        [71, 33],
        [71, 36],
      ],
      'F'
    )
    arc(
      [
        [64, 23],
        [67, 27],
        [69, 32],
        [69, 35],
      ],
      'g'
    )
    p.poly(
      [
        [68, 25],
        [72, 33],
        [73, 37],
        [70, 37],
        [70, 31],
      ],
      ink.Y
    )
    if (high)
      p.poly(
        [
          [69, 32],
          [73, 35],
          [74, 43],
          [68, 40],
        ],
        ink.F
      )
  } else if (age === 1) {
    arc(
      [
        [70, 25],
        [73, 33],
        [73, 42],
        [71, 47],
      ],
      'f'
    )
    arc(
      [
        [71, 33],
        [72, 39],
        [71, 44],
      ],
      'F'
    )
    if (high)
      arc(
        [
          [71, 45],
          [70, 50],
          [68, 53],
        ],
        'F'
      )
  } else if (age === 2) {
    arc(
      [
        [74, 37],
        [74, 38],
      ],
      'o'
    )
    arc(
      [
        [72, 45],
        [71, 47],
      ],
      'f'
    )
  }
}

export function draw(p, clip, i) {
  const [x, y, lean, dip, back, front, lift, sx, sy, handX, handY, dx, dy, wind] = keys[clip][i]
  const chest = x + Math.round(lean * 0.6)
  const hx = x + lean - 8,
    hy = y - 27 + dip
  flutter(p, mantle, chest - 24, y - 12, wind)
  greave(p, x - 2, y, back, 0, false)
  greave(p, x + 2, y, front, lift, true)
  const elbowX = Math.round((chest + handX) / 2) + 2
  const elbowY = Math.round((y - 7 + handY) / 2) + 2
  band(p, chest + 3, y - 8, elbowX, elbowY, 3, 'k')
  band(p, elbowX, elbowY, handX, handY, 3, 'k')
  band(p, chest + 3, y - 8, elbowX, elbowY, 2, 'a')
  band(p, elbowX, elbowY, handX, handY, 2, 's')
  p.line(elbowX, elbowY - 2, handX, handY - 2, ink.l)
  p.stamp(chest - 8, y - 14, cuirass, p.kit.body)
  p.kit.pack(chest - 10, y + 1)
  if (handY < 32) {
    p.stamp(elbowX - 3, elbowY - 2, knee, ink)
    p.line(handX + 2, handY + 1, elbowX + 2, elbowY - 1, ink.l)
  }
  const shieldX = chest - 12 + sx,
    shieldY = y - 8 + sy - Math.max(0, y - 45)
  p.stamp(chest - 10 + Math.round(sx / 2), y - 11, pauldron, p.kit.body)
  p.kit.spikes(chest - 6, y - 9)
  flutter(p, plume, hx - 10, hy - 8, wind)
  p.stamp(hx + 4, hy - 3, crest, ink)
  p.stamp(hx, hy, helm, p.kit.helm)
  p.kit.crown(hx + 9, hy)
  // The blade lights the rim as it passes the head.
  if (handY < 37 && clip !== 'hurt') {
    p.line(hx + 17, hy + 5, hx + 17, hy + 7, ink.Y)
    p.dot(hx + 16, hy + 4, ink.y)
    p.dot(hx + 15, hy + 3, ink.o)
    p.line(hx + 17, hy + 10, hx + 17, hy + 12, ink.y)
  }
  if (clip === 'idle' && i === 3) {
    p.line(hx + 10, hy + 2, hx + 11, hy + 2, ink.W)
    p.line(hx + 9, hy + 3, hx + 10, hy + 3, ink.W)
  }
  if (p.kit.shield) {
    p.stamp(shieldX, shieldY, guard, p.kit.guard)
    // A coal moves up through the little enameled badge.
    if ((i & 3) === 1) p.dot(shieldX + 7, shieldY + 4, ink.W)
    if ((i & 3) === 2) p.dot(shieldX + 6, shieldY + 6, ink.W)
  } else {
    band(p, chest - 6, y - 5, shieldX + 6, shieldY + 6, 3, 'k')
    band(p, chest - 6, y - 5, shieldX + 6, shieldY + 6, 2, 's')
    p.stamp(shieldX + 3, shieldY + 3, fist, ink)
  }
  p.kit.offhand(shieldX + 6, shieldY + 6)
  streak(p, clip, i)
  if (!p.kit.weapon(handX, handY, Math.atan2(dy, dx))) emberblade(p, handX, handY, dx, dy, i)
  p.stamp(handX - 3, handY - 2, fist, ink)
  p.kit.ring(handX, handY)
}

export { ink as palette }
