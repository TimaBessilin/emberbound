// Bastion. A squat reliquary knight, lit from the upper left.
// The breastplate, cheek guard and hammer all carry the same sun lozenge.
const color = {
  '#': '#100e20',
  k: '#211d36',
  d: '#30344e',
  m: '#475375',
  s: '#697da2',
  c: '#98b5d0',
  i: '#d8e7ef',
  W: '#fffae0',
  b: '#693039',
  t: '#a25432',
  o: '#db8436',
  g: '#ffb94c',
  y: '#ffe584',
  Y: '#fff7ae',
  u: '#321c49',
  v: '#54286b',
  p: '#7c3985',
  r: '#b34e90',
  h: '#ed87b4',
  F: '#ff641c',
  f: '#ffa322',
}

const helm = [
  '.....#########....',
  '...##iiWWiiygg##..',
  '..#iiicccssggccc#.',
  '.#icccssmmmggssci#',
  '.#ssmmmkkkkggkkdd#',
  '#kmmmkk####yY#####',
  '#kdd#btooyYWWWYgo#',
  '#kdd#oyYWWWYYWWYg#',
  '#kmd######gYWg####',
  '#kmmssddd#gyWg#ms#',
  '#ddmccss##oyYg#ss#',
  '.#dmsckmm#oyYt#dm#',
  '.#ddmskmm#tggt#dm#',
  '..#kdmmskkbtobmm#.',
  '...#kkdmmmdtbbdk#.',
  '....##kddsmmmd##..',
  '......###kk###....',
  '.........##.......',
]
const wing = [
  '##.........',
  '#Yy#.......',
  '.#YYg#.....',
  '.#gyygg##..',
  '..#ooggot#.',
  '##.#oggtb#.',
  '#yg##ogto#.',
  '.#yggggoo#.',
  '.#tooogog#.',
  '..##ttggbt#',
  '....#tyYog#',
  '.....#tot#.',
  '......###..',
]
const pauldron = [
  '....#######....',
  '..##yyygggg##..',
  '.#YogWiiiicog#.',
  '.#gWcccssssmog#',
  '#yccsssmmmddot#',
  '#ommmddggddddg#',
  '#tdddkgYYgkkgo#',
  '#tdkkkkoobgggt#',
  '.#boogggggttb#.',
  '..#tttoottb##..',
  '...###k####....',
  '......#........',
]
const corselet = [
  '...#################..',
  '..#mccdmvrrppvvumssg#.',
  '.#smddd#uppppvvucsdmg#',
  '#ddk#iicckuvvu#msckdo#',
  '#dk#sscccigoygicsmmd#.',
  '.##dsmmscsgYygmsmdkk#.',
  '..#kdmmmsmogobdmkk#...',
  '..#kkdkdddmgtdkkkd#...',
  '..#kktbbcickbdktkk#...',
  '..#kdoooottbbbbbkk#...',
  '..#kkdkkkkygokkktb#...',
  '..#mbttogoyWgtoogt#...',
  '.#sdoogtttygobbbtb#...',
  '.#dmmddkvrpvvvkmms#...',
  '#mssmd#vprrpvukmmdd#..',
  '#dtgt#uvpptpvuktttb#..',
  '.####.uvpoYgpuk####...',
  '......uvvpopvu#.......',
  '......#uvvpvu#........',
  '.......##uvv#.........',
  '.........###..........',
]
const gorget = [
  '.#######...........',
  '#vhrrppp###########',
  '#phrppppvvvvuppprv#',
  '.#rrpvvpppppvppvu#.',
  '..###uuvvvvpvvuu#..',
  '.....###########...',
]
const cape = [
  '...........######..',
  '.........##hrrpvv#.',
  '.......##rpppvvvu#.',
  '......#rprrpvvvvuu#',
  '.....#rprrpvppuvuu#',
  '....#rprrpvvpuuvuu#',
  '...#pprrppvppuuvuu#',
  '...#prrppvppuuuvuu#',
  '..#rprppvvpuuuvvuu#',
  '..#prppvvppuuuvuu#.',
  '.#prppvvvpuuuvvuu#.',
  '.#prpvvvppuuuvuuu#.',
  '.#rpvvvppuuuvvuu#..',
  '#prpvvvpuuuvvuu#...',
  '#rppvvppuuuvuu#....',
  '#ppvvppuuuvvuu#....',
  '#pvvvpuuuvvuuu#....',
  '#pvppuuuvvuuu#.....',
  '#vppuuuvvuuu#......',
  '#ppuuuvvuuuu#......',
  '#ttbuuuuuubt#......',
  '#gygobbbtog#.......',
  '.####gggo##........',
  '.....####..........',
]
const boot = [
  '..######.....',
  '.#mcissd#....',
  '.#dssmmd##...',
  '..#msciic##..',
  '.#dmmddsscc#.',
  '#bttoogggoob#',
  '#############',
]
const knee = ['..####...', '.#iicc#..', '#ccssmm#.', '#ssggmm#.', '#dmoomd#.', '.#ddmd#..', '..####...']
const fist = ['..####..', '.#iicc#.', '#ciiscs#', '#mccsms#', '#ddmmdk#', '.#kkdk#.', '..####..']
const hammer = [
  '.#####.....#####.',
  '#iWiot#####tgcii#',
  '#iistgciWictgosi#',
  '#ccsbooooooobssc#',
  '#smdbtogygotbdms#',
  '#mdkbgoyYyogbkdm#',
  '#sdmbtogygotbmss#',
  '#csmbttooottbmsc#',
  '#mmdtgmsssmgtdmm#',
  '#boottkkdkkttoob#',
  '.#####togot#####.',
  '......#tbt#......',
]

// Clean diagonal silhouette for the held pose. The bands are always
// three pixels wide here, even when the hand bobs by a single pixel.
const guardHead = [
  '........##.......',
  '......##Wi#......',
  '....##iiccc#.....',
  '..##cccssss#.....',
  '.#icsssmmdg#.....',
  '.#ssmmdtogg#.....',
  '.#mdtogyotbs#....',
  '..#gyotbdybci#...',
  '..#ootbmyYgci#...',
  '...#bdmyYWYoc#...',
  '...#dddmgygbog#..',
  '....#smdmotygo#..',
  '....#kddogyootc#.',
  '.....#oggotdmci#.',
  '.....#ttbmmssiic#',
  '......#mmsscci##.',
  '......#sscci##...',
  '.......#sc##.....',
  '........##.......',
]

// Body, front step, rear lift, grip, head, trailing cloth and helmet offset.
// Feet take the load before contact. The hammer follows through as the hips brake.
const poses = {
  idle: [
    [30, 28, 0, 0, 0, 27, 40, 46, 29, 0, 0],
    [30, 28, 0, 0, 0, 27, 40, 46, 29, 1, 0],
    [30, 27, 0, 0, 0, 27, 39, 46, 28, 1, 0],
    [30, 27, 0, 0, 0, 27, 39, 46, 27, 2, 0],
    [30, 27, 0, 0, 0, 27, 39, 46, 27, 2, 0],
    [30, 28, 0, 0, 0, 27, 40, 46, 28, 1, 0],
    [30, 28, 0, 0, 0, 27, 40, 46, 28, 0, 0],
    [30, 28, 0, 0, 0, 27, 40, 46, 29, 0, 0],
  ],
  slash: [
    [29, 29, -1, 0, 0, 26, 41, 45, 27, 0, -1],
    [27, 30, -3, 1, 0, 25, 38, 40, 20, -1, -1],
    [26, 30, -3, 2, 0, 26, 36, 34, 14, -2, -1],
    [32, 27, 4, 3, 0, 36, 32, 50, 15, 2, 1],
    [40, 29, 10, 0, 1, 47, 35, 68, 34, 7, 3],
    [41, 31, 10, 0, 1, 48, 38, 67, 42, 8, 3],
    [39, 31, 10, 0, 1, 46, 40, 66, 45, 7, 3],
    [36, 30, 7, 1, 0, 39, 41, 61, 42, 5, 1],
    [33, 29, 4, 2, 0, 34, 41, 55, 36, 2, 1],
    [31, 28, 1, 1, 0, 30, 40, 50, 31, 0, 0],
  ],
  heavy: [
    [29, 30, 0, 0, 0, 29, 42, 50, 35, 0, -1],
    [28, 29, -1, 0, 0, 34, 37, 48, 18, -1, -1],
    [27, 27, -3, 2, 0, 34, 29, 23, 10, -2, -1],
    [26, 25, -5, 4, 0, 32, 24, 12, 14, -3, -1],
    [26, 26, -4, 5, 0, 32, 25, 11, 16, -3, -1],
    [33, 25, 6, 4, 0, 42, 26, 56, 12, 4, 0],
    [41, 31, 13, 0, 2, 46, 39, 66, 45, 10, 4],
    [42, 32, 13, 0, 2, 46, 41, 67, 45, 11, 4],
    [41, 32, 13, 0, 1, 46, 42, 67, 45, 10, 4],
    [38, 31, 10, 0, 0, 44, 42, 65, 45, 6, 2],
    [34, 31, 6, 2, 0, 37, 43, 59, 44, 2, 1],
    [31, 29, 2, 1, 0, 31, 41, 51, 34, 0, 0],
  ],
  hurt: [
    [27, 28, -1, 1, 0, 27, 39, 46, 25, 1, -2],
    [25, 30, -2, 0, 0, 24, 40, 45, 28, 1, -4],
    [27, 30, -1, 0, 0, 25, 42, 46, 31, -1, -2],
    [29, 29, 0, 0, 0, 27, 41, 47, 30, 0, 0],
  ],
}

// Rounded here so diagonals meet neighbouring armour exactly on the grid.
function stroke(p, x1, y1, x2, y2, width, ink) {
  const n = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1), 1)
  const h = (width - 1) / 2
  for (let i = 0; i <= n; i++) {
    p.rect(x1 + ((x2 - x1) * i) / n - h, y1 + ((y2 - y1) * i) / n - h, width, width, color[ink])
  }
}

function leg(p, x, y, footX, footY, forward) {
  const sign = forward ? 1 : -1
  const kx = Math.round((x + footX) / 2) + sign * (3 + Math.round((y - 40) * 0.33))
  const ky = Math.round((y + footY - 6) / 2)
  stroke(p, x, y, kx, ky, 10, '#')
  stroke(p, x, y, kx, ky, 8, 'd')
  stroke(p, kx, ky, footX, footY - 4, 8, '#')
  stroke(p, kx, ky, footX, footY - 4, 6, 'm')
  stroke(p, kx - 1, ky, footX - 1, footY - 4, 3, 'c')
  p.stamp(footX - 5, footY - 6, boot, p.kit.boots)
  p.stamp(kx - 3 + sign, ky - (forward ? 3 : 2), knee, p.kit.boots)
}

function mantle(p, x, y, trail, frame) {
  const wave = frame < 0 ? 0 : [0, -1, -1, 0, 1, 1, 0, 0][frame]
  cape.forEach((line, row) => {
    const tip = row / cape.length
    const flutter = Math.round(trail * tip * tip)
    const left = x - 20 - flutter + (row >= 7 && row <= 16 ? wave : 0)
    p.stamp(left, y - 2 + row, [line], p.kit.coat)
  })
}

function arm(p, x, y, handX, handY, far) {
  const ex = Math.round((x + handX) / 2) + (far ? 2 : -2)
  const ey = Math.round((y + handY) / 2) + (Math.abs(x - handX) > 16 ? 2 : 4)
  stroke(p, x, y, ex, ey, 8, '#')
  stroke(p, x, y, ex, ey, 6, 'd')
  stroke(p, ex, ey, handX, handY, 8, '#')
  stroke(p, ex, ey, handX, handY, 6, 'd')
  stroke(p, ex, ey - 1, handX, handY - 1, 3, far ? 'm' : 's')
  p.line(ex - 1, ey - 2, handX - 1, handY - 2, far ? color.s : color.i)
  p.line(ex - 2, ey, handX - 2, handY, color.m)
  p.stamp(ex - 3, ey - 2, ['.####.', '#iggt#', '#tyob#', '.#bb#.', '..##..'], color)
}

// Sample the engraved face directly. Integer centres and cardinal positions
// keep its metal rim from crawling as the grip changes.
function weapon(p, x, y, hx, hy, still) {
  const dx = hx - x,
    dy = hy - y
  const length = Math.hypot(dx, dy)
  const a = dx / length,
    b = dy / length
  const ox = x - Math.round(6 * a),
    oy = y - Math.round(6 * b)
  stroke(p, ox, oy, hx, hy, 5, '#')
  stroke(p, ox, oy, hx, hy, 3, 'b')
  p.line(ox - 1, oy - 1, hx - 1, hy - 1, color.g)
  p.line(ox, oy, hx, hy, color.t)
  p.stamp(ox - 2, oy - 2, ['.###.', '#ygb#', '#gtb#', '#bbk#', '.###.'], color)
  if (still) {
    p.stamp(hx - 7, hy - 9, guardHead, color)
    return
  }
  for (let v = -11; v <= 11; v++) {
    for (let u = -11; u <= 11; u++) {
      const ix = Math.round(v * a - u * b) + 8
      const iy = Math.round(-u * a - v * b) + 6
      const ink = hammer[iy]?.[ix]
      if (ink && ink !== '.') p.dot(hx + u, hy + v, color[ink])
    }
  }
}

// The hammer sweeps through two distinct arcs. The long, almost vertical
// stroke loses all its momentum on the ground, unlike the quick lateral jab.
function trailMark(p, clip, i) {
  if (clip === 'heavy' && i === 5) {
    p.poly(
      [
        [10, 9],
        [19, 5],
        [32, 3],
        [44, 4],
        [56, 8],
        [49, 11],
        [44, 9],
        [33, 6],
        [24, 6],
      ],
      color.o
    )
    p.poly(
      [
        [18, 6],
        [28, 3],
        [40, 3],
        [53, 8],
        [52, 10],
        [42, 6],
        [32, 4],
      ],
      color.y
    )
    p.line(31, 3, 42, 4, color.W)
    p.line(21, 10, 30, 8, color.r)
    p.line(11, 13, 15, 11, color.g)
  } else if (clip === 'heavy' && i === 6) {
    p.poly(
      [
        [44, 6],
        [54, 8],
        [62, 13],
        [69, 22],
        [74, 32],
        [76, 44],
        [68, 46],
        [67, 32],
        [63, 22],
        [54, 13],
      ],
      color.F
    )
    p.poly(
      [
        [49, 7],
        [55, 9],
        [65, 16],
        [71, 24],
        [75, 35],
        [75, 43],
        [71, 43],
        [70, 31],
        [61, 16],
      ],
      color.g
    )
    p.poly(
      [
        [53, 8],
        [63, 14],
        [70, 23],
        [74, 30],
        [75, 40],
        [73, 40],
        [71, 29],
        [66, 20],
      ],
      color.Y
    )
    p.line(72, 28, 75, 39, color.W)
    p.line(64, 13, 69, 18, color.y)
    p.line(71, 20, 74, 26, color.g)
    p.line(64, 30, 66, 35, color.o)
    p.line(60, 24, 61, 26, color.f)
    p.line(74, 21, 76, 25, color.o)
  } else if (clip === 'slash' && i === 3) {
    p.poly(
      [
        [32, 10],
        [39, 8],
        [52, 10],
        [53, 13],
        [41, 10],
      ],
      color.o
    )
    p.line(38, 8, 47, 9, color.y)
  } else if (clip === 'slash' && i === 4) {
    p.poly(
      [
        [40, 9],
        [52, 10],
        [63, 15],
        [71, 23],
        [74, 32],
        [65, 34],
        [62, 23],
        [53, 15],
      ],
      color.o
    )
    p.poly(
      [
        [44, 9],
        [55, 11],
        [64, 15],
        [71, 23],
        [73, 29],
        [69, 30],
        [65, 21],
        [58, 15],
      ],
      color.y
    )
    p.line(63, 15, 71, 23, color.W)
    p.line(68, 15, 72, 19, color.g)
    p.line(56, 18, 61, 22, color.f)
  }
}

function flash(p, clip, i, hx, hy) {
  const sparks = (x, y, w, ink) => {
    p.line(x - w, y, x + w, y, color[ink])
    p.line(x, y - w, x, y + w, color[ink])
    p.dot(x, y, color.W)
  }
  if (clip === 'heavy') {
    if (i === 4) sparks(hx, hy, 3, 'Y')
    if (i === 6) {
      p.poly(
        [
          [55, 44],
          [66, 50],
          [76, 40],
          [74, 51],
          [78, 54],
          [60, 54],
        ],
        color.f
      )
      p.poly(
        [
          [59, 48],
          [67, 52],
          [74, 46],
          [72, 52],
          [76, 54],
          [61, 54],
        ],
        color.Y
      )
      p.line(63, 54, 73, 54, color.W)
      sparks(hx, hy, 2, 'Y')
    } else if (i === 7) {
      p.poly(
        [
          [50, 41],
          [62, 50],
          [65, 54],
          [60, 54],
        ],
        color.o
      )
      p.poly(
        [
          [52, 43],
          [62, 51],
          [63, 54],
        ],
        color.Y
      )
      p.poly(
        [
          [73, 50],
          [77, 45],
          [76, 51],
          [73, 54],
        ],
        color.f
      )
      p.line(73, 54, 78, 47, color.Y)
      p.line(49, 49, 54, 51, color.g)
      p.line(57, 40, 60, 44, color.y)
      p.line(74, 37, 73, 41, color.g)
      sparks(63, 37, 1, 'g')
    } else if (i === 8) {
      p.line(48, 38, 53, 41, color.g)
      p.line(55, 36, 57, 39, color.f)
      p.line(77, 39, 76, 42, color.Y)
      p.line(75, 32, 74, 34, color.f)
      p.line(46, 46, 49, 48, color.o)
      sparks(61, 33, 1, 'o')
    } else if (i === 9) {
      p.line(51, 34, 52, 35, color.o)
      p.line(77, 31, 77, 32, color.f)
      p.line(44, 36, 45, 37, color.g)
    }
  } else if (clip === 'slash') {
    if (i === 4) {
      sparks(73, 34, 3, 'Y')
      p.line(74, 31, 77, 28, color.g)
      p.line(73, 37, 77, 40, color.g)
    } else if (i === 5) {
      p.line(76, 27, 78, 25, color.f)
      p.line(74, 35, 78, 34, color.y)
      p.line(75, 42, 77, 44, color.o)
    }
  }
}

export function draw(p, clip, i) {
  const [x, y, step, lift, heel, gripX, gripY, hx, hy, trail, tilt] = poses[clip][i]
  const handX = Math.round((hx - gripX) * 0.44) + gripX
  const handY = Math.round((hy - gripY) * 0.44) + gripY
  const nod = tilt >= 3 ? 2 : tilt < -1 ? -1 : 0
  trailMark(p, clip, i)
  mantle(p, x, y, trail, clip === 'idle' ? i : -1)
  leg(p, x + 5, y + 12, 40 + step, 54 - lift, true)
  leg(p, x - 6, y + 12, 21 + 2 * heel, 54, false)
  arm(p, x + 7, y + 4, handX, handY, true)
  p.stamp(x - 10, y, corselet, p.kit.body)
  p.kit.pack(x - 10, y + 10)
  p.stamp(x - 10 + tilt, y - 16 + nod, helm, p.kit.helm)
  p.kit.crown(x + tilt, y - 16 + nod)
  p.stamp(x - 16 + tilt, y - 17 + nod, wing, color)
  p.stamp(x - 10 + tilt, y - 1 + nod, gorget, color)
  arm(p, x - 8, y + 5, gripX, gripY, false)
  p.stamp(x - 15 + tilt, y - 2 + nod, pauldron, p.kit.body)
  p.kit.spikes(x - 9 + tilt, y)
  const swapped = p.kit.weapon(gripX, gripY, Math.atan2(hy - gripY, hx - gripX))
  if (!swapped) weapon(p, gripX, gripY, hx, hy, clip === 'idle')
  p.stamp(handX - 4, handY - 3, fist, color)
  p.stamp(gripX - 4, gripY - 3, fist, color)
  p.kit.offhand(gripX - 4, gripY + 1)
  p.kit.ring(handX, handY)
  if (!swapped) flash(p, clip, i, hx, hy)
  if (clip === 'idle') {
    const glint = [5, 6, 8, 10, 11, 11, 9, 7][i]
    p.line(x - 10 + glint, y - 15, x - 9 + glint, y - 15, color.W)
    if (!swapped && (i === 3 || i === 4)) {
      p.dot(hx + 1, hy - 1, color.Y)
      p.dot(hx + 1, hy, color.W)
    }
  }
}

export { color as palette }
