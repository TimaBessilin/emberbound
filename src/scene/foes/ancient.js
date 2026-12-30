// Ancient Dragon. Draw from back to front. The long upper jaw and the
// scales at the throat share a pivot, so the bite can open under the snout.
const ink = {
  k: '#160f22',
  b: '#311631',
  p: '#521b38',
  v: '#812039',
  r: '#ae2636',
  s: '#e04030',
  h: '#ff7442',
  a: '#834038',
  o: '#d6752c',
  g: '#ffbc46',
  y: '#ffe397',
  w: '#fffae0',
  d: '#464060',
  m: '#88718a',
  l: '#ceafa0',
  i: '#ffebc5',
  f: '#ff470f',
  t: '#ff941d',
}
const skull = [
  '..................kkk...........',
  '..............kkkkshk...........',
  '..........kkkkhsssrk....kk......',
  '........kkhssrrsrsk..kkksk......',
  '.......khsrvsrpkvkkkkshrk.......',
  '......khsvvsrkpprrrsrrvk........',
  '.....ksrrrhskpvsrhhrvpk.........',
  '....khsssssshhssrrvvpbk.........',
  '...ksrkkkhhssrrrrpssoakkk.......',
  '...krkgwkkyvvrrvspakkgyrskk.....',
  '.kkshkgwyygkkkrsakabbrghrrsk....',
  'khsrrrkkggtffkkkrrrpbpkssrrk....',
  'kskkrsvvkkkkkrvrshrrvkkkvvpk....',
  'krvvrvpshssshsrrrppbkgakkpk.....',
  'kppprrsvvrrrppppbbkkgyk..k......',
  '.kvvvbkkbbbbbbbbkk.kyk..........',
  '..kkkk..kkkkkkkk...kk...........',
]
const horn = [
  '....................kkk',
  '.................kkkwik',
  '.............kkkkwillk.',
  '.........kkkkwiilllmk..',
  '.....kkkkwiilllmmddk...',
  '...kkwiilllmddkkkkk....',
  '.kkwillmddkkk..........',
  'killmddkk..............',
  'kmmddkk................',
  '.kkk...................',
]
const claw = [
  '......kkkkkk...',
  '...kkkshhssrk..',
  '..kssrvsrrrvk..',
  '.kshrssshrvbpk.',
  '.krrksrvkrvkbk.',
  'kiklkrlkilkllk.',
  'klikklkkmkkmk..',
  'kk..kk..kkk....',
]
// Core, shoulders, skull position, jaw opening, wing wrist height,
// leading talon, tail tip, breath and wing sweep.
const poses = {
  idle: [
    [49, 34, 20, 17, 1, 7, 39, 54, 30, 0, 0],
    [49, 33, 20, 16, 1, 6, 39, 54, 28, 0, -1],
    [49, 32, 21, 15, 2, 5, 39, 54, 26, 0, -1],
    [49, 32, 21, 15, 3, 4, 39, 54, 25, 0, -2],
    [49, 33, 21, 16, 3, 5, 39, 54, 26, 0, -1],
    [49, 34, 20, 17, 2, 6, 39, 54, 28, 0, 0],
    [49, 35, 20, 18, 1, 8, 39, 54, 31, 0, 1],
    [49, 35, 19, 18, 1, 8, 39, 54, 33, 0, 1],
  ],
  slash: [
    [50, 34, 21, 17, 1, 8, 40, 54, 29, 0, 0],
    [52, 33, 24, 15, 4, 10, 40, 50, 25, 0, 1],
    [53, 31, 25, 13, 6, 8, 37, 43, 23, 0, 2],
    [48, 30, 19, 14, 7, 5, 28, 35, 26, 0, -3],
    [41, 34, 9, 18, 5, 3, 11, 41, 32, 0, -6],
    [40, 36, 10, 20, 2, 4, 12, 46, 33, 0, -5],
    [43, 37, 12, 20, 1, 7, 18, 51, 35, 0, -2],
    [45, 36, 14, 19, 1, 8, 24, 54, 34, 0, -1],
    [47, 35, 17, 18, 1, 9, 31, 52, 33, 0, 0],
    [49, 34, 19, 17, 1, 8, 38, 54, 31, 0, 0],
  ],
  heavy: [
    [50, 36, 21, 19, 2, 9, 39, 54, 33, 0, 0],
    [51, 37, 23, 20, 2, 11, 40, 54, 31, 0, 2],
    [52, 35, 25, 17, 3, 10, 40, 54, 28, 0, 2],
    [52, 31, 26, 12, 4, 7, 41, 51, 26, -1, 1],
    [52, 29, 25, 11, 5, 5, 40, 48, 24, -2, 0],
    [49, 30, 22, 12, 7, 3, 38, 51, 28, -3, -2],
    [44, 34, 16, 16, 8, 3, 34, 54, 31, 1, -5],
    [43, 35, 15, 17, 8, 4, 34, 54, 33, 2, -5],
    [43, 36, 15, 18, 7, 6, 34, 54, 35, 3, -4],
    [44, 37, 16, 19, 5, 8, 34, 54, 36, 4, -3],
    [46, 36, 17, 18, 3, 9, 36, 54, 35, 5, -2],
    [48, 35, 19, 17, 2, 8, 38, 54, 33, 0, 0],
  ],
  hurt: [
    [53, 32, 25, 15, 4, 4, 41, 54, 25, 0, 1],
    [54, 31, 28, 13, 5, 6, 42, 51, 22, 0, 2],
    [52, 36, 24, 19, 3, 10, 41, 53, 27, 0, 1],
    [50, 35, 21, 18, 1, 9, 40, 54, 33, 0, 0],
  ],
}
export function ancientDragon(p, clip, i) {
  const [x, y, s, t, gap, w, fx, fy, tip, heat, sweep] = poses[clip][i]
  const fill = (k, ...a) => p.poly(a, ink[k])
  const line = (k, ...a) => p.line(...a, ink[k])
  // Tail runs behind the far leg. A forked golden barb folds towards the back.
  const u = 76 - Math.floor((tip - 22) * 0.3)
  for (const [r, c] of [
    [5, 'k'],
    [4, 'v'],
    [2, 'r'],
  ]) {
    for (let n = -r; n <= r; n++) line(c, x + 1, y + 6 + n, 68, 48 + n)
  }
  fill('k', [63, 43], [70, 43], [u - 1, tip], [u + 3, tip + 4], [74, 46], [70, 51], [64, 52])
  fill('r', [63, 45], [71, 44], [u, tip + 2], [u + 2, tip + 4], [73, 46], [69, 50], [63, 50])
  line('h', u, tip + 3, 71, 45)
  fill('k', [u, tip + 6], [u - 4, tip - 3], [u, tip - 1], [u + 2, tip - 5], [u + 3, tip + 2])
  fill('g', [u, tip + 3], [u - 2, tip - 1], [u + 1, tip], [u + 2, tip - 2])
  const limb = (ax, ay, bx, by, width, shade) => {
    const dx = bx - ax,
      dy = by - ay,
      L = Math.hypot(dx, dy) || 1
    for (const [r, k] of [
      [width, 'k'],
      [width - 1, 'p'],
      [width - 2, shade],
    ]) {
      for (let j = -r * 2; j <= r * 2; j++) {
        const u = j * 0.5
        line(k, ax + (u * dy) / L, ay - (u * dx) / L, bx + (u * dy) / L, by - (u * dx) / L)
      }
    }
  }
  limb(x - 4, y, 29, 50, 5, 'p')
  p.stamp(22, 47, claw, { ...ink, s: ink.v, h: ink.r, i: ink.l })
  // Scarred sail with three articulated ribs, lit by the furnace in the throat.
  const wx = 57 + sweep
  const wing = (k, ...a) => fill(k, ...a.map(([a, b]) => [wx + a, w + b]))
  wing(
    'k',
    [-15, 30],
    [-8, 8],
    [-3, 2],
    [2, 0],
    [14, 6],
    [19, 15],
    [18, 26],
    [12, 20],
    [8, 22],
    [4, 29],
    [-1, 24],
    [-5, 23]
  )
  wing(
    'p',
    [-10, 24],
    [-6, 9],
    [-1, 4],
    [2, 2],
    [13, 7],
    [18, 16],
    [17, 22],
    [13, 18],
    [7, 21],
    [4, 26],
    [-2, 22]
  )
  wing('v', [-6, 18], [-1, 5], [4, 23], [0, 20], [-4, 21])
  wing('r', [1, 4], [6, 19], [9, 16], [9, 12])
  wing('v', [5, 5], [13, 9], [16, 17], [12, 15])
  for (const [a, b] of [
    [5, 24],
    [12, 19],
    [18, 17],
  ]) {
    line('k', wx, w + 3, wx + a, w + b)
    line('s', wx + 1, w + 3, wx + a + 1, w + b - 1)
  }
  wing('k', [-15, 27], [-9, 8], [-4, 2], [1, -1], [6, -2], [1, 4], [-4, 9], [-11, 28])
  wing('s', [-14, 26], [-8, 8], [-3, 3], [1, 1], [-5, 9], [-11, 26])
  line('h', wx - 8, w + 8, wx - 3, w + 3)
  line('i', wx, w + 1, wx + 3, w)
  // The neck stretches from the shoulder to the jaw.
  limb(x + 2, y + 5, s + 16, t + 13, 10, 'v')
  fill(
    'k',
    [x - 11, y - 5],
    [x, y - 9],
    [x + 11, y - 5],
    [x + 15, y + 6],
    [x + 7, y + 15],
    [x - 12, y + 11],
    [x - 16, y + 4]
  )
  fill(
    'r',
    [x - 10, y - 4],
    [x, y - 8],
    [x + 10, y - 4],
    [x + 13, y + 6],
    [x + 6, y + 13],
    [x - 11, y + 10],
    [x - 14, y + 4]
  )
  for (let n = 0; n < 4; n++) {
    const a = x - 13 + n * 2,
      b = y + 2 + n * 2
    fill('b', [a, b], [a + 12, b - 2], [a + 8, b + 3], [a + 3, b + 4])
    line(n < 2 ? 'g' : 'o', a + 1, b, a + 10, b - 1)
  }
  // Hips and armored hind toes
  limb(x + 6, y + 1, 61, 48, 7, 'v')
  p.stamp(54, 47, claw, ink)
  for (let n = 0; n < 2; n++) {
    line('b', 55 + n * 2, y + 6 + n * 3, 62 + n, y + 5 + n * 3)
    line('s', 56 + n * 2, y + 7 + n * 3, 62 + n, y + 6 + n * 3)
  }
  for (let n = 0; n < 3; n++) {
    const a = x + 1 + n * 3,
      b = y - 5 + n * 3
    fill('k', [a, b], [a + 10, b - 3], [a + 8, b + 3], [a + 3, b + 5])
    fill('s', [a + 2, b], [a + 8, b - 2], [a + 7, b + 2], [a + 4, b + 3])
    line('h', a + 3, b, a + 7, b - 1)
  }
  const elbow = Math.round((fx + x) / 2) + 2
  limb(x, y + 1, elbow, fy - 11, 5, 'v')
  limb(elbow, fy - 11, fx, fy - 4, 5, 'r')
  for (let n = 1; n <= 3; n++) {
    const X = Math.round(elbow + ((fx - elbow) * n) / 4) - 2,
      Y = fy - 13 + n * 2
    line('k', X - 2, Y + 1, X + 5, Y)
    line(n === 1 ? 'g' : 'h', X - 1, Y, X + 3, Y - 1)
  }
  p.stamp(fx - 7, fy - 7, claw, ink)
  // Jaw, exposed ivory fangs and inner heat
  const j = t + 16 + gap
  fill('k', [s + 2, j - 3], [s + 16, t + 12], [s + 21, t + 15], [s + 12, j + 3], [s + 3, j + 2])
  fill(heat ? 'f' : 'p', [s + 4, j - 3], [s + 16, t + 13], [s + 19, t + 15], [s + 10, j + 1])
  line('r', s + 4, j + 1, s + 12, j + 1)
  line('o', s + 12, j + 1, s + 17, t + 16)
  for (let n = 0; n < 3; n++) {
    const a = s + 4 + n * 3
    line('i', a, j - 2, a + 1, j - 4)
  }
  fill('k', [s + 8, t + 8], [s + 11, t - 2], [s + 22, t - 10], [s + 18, t - 3], [s + 16, t + 4])
  fill('m', [s + 10, t + 6], [s + 12, t - 2], [s + 20, t - 8], [s + 16, t - 2])
  line('l', s + 12, t - 2, s + 18, t - 6)
  p.stamp(s + 10, t - 6, horn, ink)
  p.stamp(s, t, skull, ink)
  p.stamp(s + 14, t - 1, horn, ink)
  line('h', s + 4, t + 7, s + 14, t + 9)
  line('g', s + 8, t + 7, s + 10, t + 7)
  for (const a of [3, 8, 13]) {
    line('k', s + a, t + 15, s + a, t + 17 + Math.min(2, gap))
    line('i', s + a, t + 15, s + a, t + 16 + Math.min(2, gap))
  }
  if (clip === 'hurt' && i < 2) line('p', s + 7, t + 10, s + 12, t + 11)
  else p.dot(s + 8, t + 10, ink.w)
  // Swallow sparks, then exhale a billowing jet.
  if (heat < 0) {
    for (let n = 0; n < 7; n++) {
      const a = n * 2.4,
        r = 15 + heat * 3 + (n % 3)
      const X = s + 4 - Math.abs(Math.cos(a) * r),
        Y = t + 19 + Math.sin(a) * r
      line(n % 2 ? 'g' : 'f', X, Y, X + 2, Y - Math.sign(Math.sin(a)))
    }
    line('y', s + 5, t + 17, s + 13, t + 17)
  }
  if (heat > 0) {
    const start = heat === 5 ? 7 : heat === 4 ? 3 : 1
    for (let n = start; n <= s + 7; n++) {
      const u = s + 7 - n,
        v = t + 19 + u * 0.28
      const plume = [0, 2, 3, 2, 1, 4, 5, 2, 0, 1, 2, 1]
      const a =
        Math.min(1 + ((u / 3) | 0) + plume[(n + heat * 3) % 12], (n - start) * 2 + 1) *
        (heat === 5 ? 0.32 : heat === 4 ? 0.63 : 1)
      line('f', n, v - a, n, v + a)
      line('t', n, v - a * 0.66, n, v + a * 0.7)
      line('y', n, v - a * 0.36, n, v + a * 0.24)
      if (n > 4 && heat < 4) p.dot(n, v, ink.w)
    }
    for (let n = 0; n < 4; n++) p.dot(2 + n * 3, t + 10 + n + (heat % 2), ink.g)
    if (heat < 4) {
      const z = t + 17 + heat
      fill('f', [5, z + 3], [7, z], [2, z - 5], [8, z - 2], [10, z + 5])
      line('t', 5, z - 2, 8, z)
      line('y', 9, z + 6, 5, z + 7)
    }
  }
  if (clip === 'slash' && i >= 3 && i <= 5) {
    for (let n = 0; n < 3; n++) {
      const X = fx - 8 + n * 3,
        Y = fy - 1 + n
      line('h', X, Y - 1, X + 3, Y - 6)
      line('y', X, Y - 1, X + 1, Y - 3)
      line('o', X + 4, Y - 7, X + 12, Y - 14)
    }
  }
  if (clip === 'idle') p.dot(s - 1 - (i % 3), t + 13 - (i % 4), ink.o)
}
