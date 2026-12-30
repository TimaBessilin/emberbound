// Vesper. Ivory and old amethyst over an empty cowl. The hand bearing
// the soul moves in opposition to the hooked glaive on the far side.
const C = {
  k: '#0e0c1d',
  z: '#211932',
  v: '#34204f',
  n: '#522970',
  p: '#743993',
  u: '#a357cd',
  l: '#ce8ff2',
  L: '#f7d9ff',
  b: '#47364b',
  s: '#796379',
  d: '#b6999a',
  w: '#e7cfab',
  W: '#fff5d6',
  a: '#975038',
  g: '#f3933d',
  y: '#ffdc78',
  m: '#103649',
  r: '#147072',
  t: '#12bc9a',
  e: '#6dfbbc',
  f: '#e9ffd8',
}
const hood = [
  '.........kkkkkk........',
  '......kkkuuupppkk......',
  '....kkuulppnnnnppkk....',
  '...kupupnnvvvnnnnnpk...',
  '..kplppnnvvznvznnuppk..',
  '.kpupnnvvzzznznupplluk.',
  '.kppnvvvzzzvnupulwwWwk.',
  'kunvvvnvvvnupuwWwddwwwk',
  'kpnvvvznnpupdwwdskkwwwk',
  'knvzzzznppdwwdskkmrkwwk',
  'kvzzzzppdwwdskkmtfkkswk',
  'kvzzvnpdwwsskmteekkwwdk',
  '.kvznvdwwdbkkffkkkwWwsk',
  '.kvvnvsddsbkkkkkwddkdk.',
  '..kvnnbssbwWdwwwdkkbkk.',
  '..kzznvbbkdswWdwwwwwk..',
  '.knvznnvzkkdskwkwkwkk..',
  'kppnvzznvvkkbssssbkk...',
  'kkkkvnnnpnnvkkkkkkk....',
  '....kkkknnpppuuk.......',
  '........kkkkkkkk.......',
]
const horn = [
  'k..............',
  'kwk............',
  'kWdk...........',
  'kwwsk...k......',
  '.kddsk..kwk....',
  '.kwdskk.kWdk...',
  '..kwwdskkddsk..',
  '..kkWwwdddsbk..',
  '...kkwwwddsbk..',
  '....kkdssbgak..',
  '......kkkyggak.',
  '........kaggtk.',
  '.........kkkkk.',
]
const plate = [
  '....kkkkkkkkkkkk...',
  '..kkpssbbwggwbsskk.',
  '.kulpbdwggkygbdwbk.',
  'kuvkkbkwdktekkdwk..',
  'kvnkkdkkwkefkkwskk.',
  'kpnkwwdkkkekkwWdk..',
  'knzkbsWwdktkdwskk..',
  '.kzkwwkbskmkskwwk..',
  '..kkbswwdkkkdwdkk..',
  '...kkdskwkkwkbsk...',
  '....kbwdskkswdk....',
  '...kkzzkbbbkzzkk...',
  '..kgygakkkkkagygk..',
  '..kaabgyyeeygaaak..',
  '..kppzkkgtykkzvuk..',
  '.kupnvzkkgkkvvnppk.',
  '.knnvzggkkkagznvuk.',
  'kpvvvkegkvkgukvznk.',
  'kvznkgakvvvkagkzvk.',
  'kzvkgakvzkvvkagkkk.',
  '.kkgaknvkkzvvkkk...',
  '.kakknvkk.knvk.....',
  '..kkvkk...kkk......',
  '...kk..............',
]
const shoulder = [
  '.....kkkkk....',
  '...kkwwddsk...',
  '..kWWwdsssdk..',
  '.kwddskkkddsk.',
  '.kwwkktekksbk.',
  'kdddkktkkwdk..',
  'kdswwkkwwskk..',
  'kskbdswdbkk...',
  'kk.kkgakkk....',
  '....kkk.......',
]
const fist = ['..kkk..', '.kwwsk.', 'kwbwdbk', 'kskwssk', '.kbwsk.', '..kkk..']
const shoe = ['.kkkkk...', '.kwdsk...', 'kksbskk..', 'kgyaabkk.', 'kbbswwdsk', 'kzzbbbssk', 'kkkkkkkkk']
const soul = [
  '....ee....',
  '..kteeek..',
  '.ktfffftk.',
  'kefefffefk',
  'ktkkefkkek',
  'krkkttkkek',
  '.kttktttk.',
  '..krererk.',
  '...kkkkk..',
]
const shroud = [
  '................kkkkkk...',
  '............kkkkppupnnkk.',
  '.........kkkullpnnnvvvzk.',
  '.......kkpupppnnvvvvvzzk.',
  '.....kkpnppnnvvvvnnvvzk..',
  '....kppnnvvvnnnppnnzzzk..',
  '...knnvvzzvnppnnzvvvzk...',
  '..kvzzzzknuunvvzznnnzk...',
  '..kzzkkkuppnvvvnnpnvkk...',
  '.kzkk.knpnnvvnnnnvvkzk...',
  '.kk..kvnvvvnnnvvvzkzk....',
  '....kvvvknpnvvzzzkzk.....',
  '...kzzkkppnzzzzkkzk......',
  '...kk.knnvzkkkknvk.......',
  '.....kvzkkk..kvnk........',
  '....kzkk....kznk.........',
  '....kk.....kzkk..........',
  '..........kkk............',
]
// pelvis x, y, lean, leading foot x, hand x y, blade orientation, soul x y, hem.
const poses = {
  idle: [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [
    31,
    41 - [0, 1, 1, 2, 2, 1, 1, 0][i],
    1,
    38,
    41,
    37 - (i >> 2),
    [-86, -85, -85, -86, -87, -88, -88, -87][i],
    17,
    [36, 35, 34, 33, 34, 35, 36, 37][i],
    [0, 1, 2, 2, 1, 0, -1, -1][i],
  ]),
  slash: [
    [30, 41, 0, 38, 41, 36, -85, 18, 35, 0],
    [28, 42, -1, 37, 40, 33, -100, 20, 33, -1],
    [27, 43, -2, 37, 38, 29, -114, 21, 32, -2],
    [34, 39, 1, 43, 46, 26, -67, 21, 33, 1],
    [41, 42, 3, 48, 53, 35, -4, 26, 37, 3],
    [42, 43, 3, 49, 54, 39, 16, 26, 37, 4],
    [41, 44, 2, 48, 53, 42, 27, 24, 39, 3],
    [37, 43, 2, 45, 49, 40, 11, 21, 39, 2],
    [34, 42, 1, 41, 46, 38, -24, 19, 38, 0],
    [32, 41, 1, 39, 43, 38, -60, 18, 37, -1],
  ],
  heavy: [
    [30, 42, 0, 38, 41, 38, -69, 18, 35, 1],
    [28, 43, -1, 37, 39, 36, -88, 20, 33, 0],
    [27, 42, -2, 36, 37, 30, -111, 21, 31, -1],
    [26, 40, -2, 36, 34, 24, -142, 22, 29, -1],
    [27, 39, -1, 37, 35, 22, -136, 23, 27, -2],
    [35, 39, 2, 44, 48, 25, -72, 24, 32, 2],
    [42, 42, 3, 50, 54, 37, 1, 26, 37, 4],
    [43, 44, 4, 50, 54, 43, 24, 27, 39, 5],
    [42, 44, 3, 49, 52, 43, 28, 25, 40, 4],
    [39, 43, 2, 45, 50, 42, 14, 23, 40, 3],
    [35, 42, 1, 41, 46, 40, -17, 20, 39, 1],
    [32, 42, 1, 39, 44, 39, -53, 18, 38, -1],
  ],
  hurt: [
    [28, 42, -2, 38, 39, 39, -74, 18, 32, 0],
    [26, 43, -2, 36, 37, 40, -58, 18, 35, 2],
    [28, 43, -1, 37, 39, 41, -62, 17, 38, 1],
    [30, 42, 0, 38, 41, 39, -74, 16, 37, 0],
  ],
}
function limb(p, x, y, X, Y) {
  for (const [radius, color] of [
    [3, C.k],
    [2, C.b],
    [1, C.s],
  ]) {
    for (let a = -radius; a <= radius; a++) {
      const n = radius - Math.floor(Math.abs(a) * 0.6)
      for (let b = -n; b <= n; b++) p.line(x + a, y + b, X + a, Y + b, color)
    }
  }
  p.line(x, y - 1, X, Y - 1, C.d)
}
function hook(p, x, y, a) {
  const projected = (u, v) => [
    x + Math.round(u * Math.cos(a) - v * Math.sin(a)),
    y + Math.round(u * Math.sin(a) + v * Math.cos(a)),
  ]
  for (let j = -2; j <= 2; j++) p.line(...projected(-7, j), ...projected(17, j), C.k)
  for (const [dy, ink] of [
    [1, C.v],
    [0, C.a],
    [-1, C.y],
  ])
    p.line(...projected(-6, dy), ...projected(16, dy), ink)
  const shape = (color, ...points) =>
    p.poly(
      points.map(([u, v]) => projected(u, v)),
      C[color]
    )
  shape('k', [14, -3], [19, -6], [21, -5], [19, -1], [21, 5], [19, 10], [15, 13], [16, 8], [15, 4], [12, 2])
  shape('r', [15, -2], [19, -5], [18, -1], [20, 5], [18, 9], [16, 11], [17, 7], [16, 3], [13, 2])
  shape('e', [17, 0], [19, 5], [18, 9], [16, 11], [18, 6])
  shape('f', [18, 2], [19, 6], [18, 8], [18, 5])
  p.stamp(
    x + Math.round(15 * Math.cos(a)) - 3,
    y + Math.round(15 * Math.sin(a)) - 3,
    ['..kkk..', '.kyygk.', 'kgtttgk', 'kyefegk', 'kgttrgk', '.kggak.', '..kkk..'],
    C
  )
}
function echo(p, clip, i) {
  const heavy = clip === 'heavy'
  if (!heavy && clip !== 'slash') return
  const dt = i - (heavy ? 6 : 4)
  if (dt < -1 || dt > 2) return
  const radius = heavy ? 32 : 28
  for (let j = 0; j < 55; j++) {
    const angle = -2.2 + dt * 0.75 + j * 0.034
    const r = radius + (dt === 1 ? 2 : 0)
    const x = 41 + Math.cos(angle) * r,
      y = 37 + Math.sin(angle) * r
    if (y > 54 || x > 78) continue
    const w = dt < 0 ? 1 : dt > 1 ? 0 : Math.floor(j / 10)
    for (let n = 0; n <= w; n++)
      p.dot(
        x - Math.cos(angle) * n,
        y - Math.sin(angle) * n,
        n === 0 ? C.e : n === 1 ? C.f : n === w ? C.m : C.t
      )
    if (j % 10 === 0) p.dot(x + 1, y - 2, C.e)
  }
}
export function draw(p, clip, i) {
  const [x, y, lean, front, hand, gy, deg, orb, oy, fold] = poses[clip][i]
  const h = x + lean,
    t = y - 27,
    a = (Math.min(deg, (Math.asin(Math.min(1, (54 - gy) / 20)) * 180) / Math.PI - 41) * Math.PI) / 180
  const kit = p.kit
  const reach = {
    idle: 6,
    slash: [5, 3, 1, 0, 0, 0, 0, 1, 3, 5][i],
    heavy: [5, 3, 1, 0, 0, 0, 0, 0, 0, 1, 3, 5][i],
    hurt: [0, 0, 2, 4][i],
  }
  const gx = hand + (kit?.armed ? Math.round(reach[clip] * (kit.wideHead ? 1.67 : 1)) : 0)
  echo(p, clip, i)
  for (const [n, row] of shroud.entries()) {
    const wave = Math.round(Math.sin(n * 0.27 + i * 0.75) * Math.max(0, 1 - n / 20) * 2)
    p.stamp(
      h - 24 + wave,
      y - 12 + n - [0, 1, 2, 1, 0, -1, -2, -1][i % 8] + Math.round(fold * (0.6 - n / 19)),
      [row],
      kit?.coat || C
    )
  }
  for (const foot of [Math.min(x - 6, 20 + Math.floor((x - 31) * 0.6)), front]) {
    limb(p, x, y + 1, foot, 49)
    p.stamp(foot - 4, 48, shoe, kit?.boots || C)
  }
  limb(p, h + 5, y - 8, gx, gy)
  p.stamp(x - 10, Math.min(y - 12, 31), plate, kit?.body || C)
  p.stamp(h - 13, t + 16, shoulder, kit?.body || C)
  kit?.spikes(h - 8, t + 19)
  kit?.pack(x - 9, y + 1)
  p.stamp(h - 10, t, hood, kit?.helm || C)
  p.stamp(h - 15, t - 5, horn, C)
  kit?.crown(h, t)
  if (clip === 'hurt' && i < 2) p.line(h + 3, t + 11, h + 8, t + 10, C.u)
  limb(p, h - 7, y - 4, orb, oy + 5)
  p.stamp(orb - 3, oy + 3, fist, C)
  for (let n = 0; n < 3; n++) {
    const rising = (i * 2 + n * 3) % 8
    p.line(orb + n * 3 - 3, oy - 3, orb + n * 3 - 4, oy - 5 - rising, C.r)
    p.dot(orb + n * 3 - 3, oy - 6 - rising, C.e)
  }
  p.stamp(orb - 5, oy - 5, soul, C)
  kit?.offhand(orb, oy + 6)
  if (!kit?.weapon(gx, gy, a)) hook(p, gx, gy, a)
  p.stamp(gx - 3, gy - 2, fist, C)
  kit?.ring(gx, gy)
}
export { C as palette }
