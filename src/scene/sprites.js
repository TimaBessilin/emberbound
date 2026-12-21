// Six-pixel units match the bevels on the wagon's tools. Shared materials keep
// original vector-free sprite art readable in both desktop and handheld views.
const colors = {
  '#': '#110e18',
  b: '#453248',
  k: '#271f2e',
  m: '#625272',
  s: '#8c879a',
  w: '#d8cabe',
  W: '#fff3d4',
  y: '#ffca52',
  Y: '#ffffb0',
  o: '#b45520',
  a: '#a86b3a',
  t: '#5c2c1d',
  r: '#9d221e',
  R: '#ed4e25',
  f: '#ff8425',
  v: '#ac5698',
  V: '#d895c5',
  l: '#527349',
  g: '#94b653',
  G: '#cad97b',
  h: '#2f5240',
  c: '#34b8c1',
  C: '#a3f9ff',
  u: '#31516c',
  U: '#70a2ce',
}

function stamp(c, rows, x, y, scale, paint) {
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i]
    for (let j = 0; j < row.length; j++) {
      const p = row[j]
      if (p === '.') continue
      let end = j + 1
      while (row[end] === p) end++
      c.fillStyle = paint?.[p] || colors[p]
      c.fillRect(x + j * scale, y + i * scale, scale * (end - j), scale)
      j = end - 1
    }
  }
}

const crown = [
  '.......##.......',
  '#.....#YY#.....#',
  '#y#..#yYYy#..#y#',
  '#Yy##yyYYyy##yY#',
  '.#YyyyyyyyyyyY#.',
  '.#yooy#RR#yooy#.',
  '.#yyyy#fr#yyyy#.',
  '.#oooooooooooo#.',
  '..############..',
]
export function drawCrown(c, x, y, scale, paint) {
  stamp(c, crown, x - 8 * scale, y, scale, paint)
}
const diadem = [
  '.....####.......',
  '...##ffff#####..',
  '..#RffRRRRRRRf#.',
  '.#fRrr####rrfff#',
  '.#Rr##....#####.',
  '#Rr#............',
  '#rr#............',
  '.##.............',
]
const hammer = [
  '.....###........',
  '....#CCC##......',
  '...#CWWCCc##....',
  '..#CWWCccucc##..',
  '.#CWCCccuucCCc#.',
  '.#CCccuuccCcCu#.',
  '..##uuuccCccu#..',
  '....##ccCcCu#...',
  '......##ccu#....',
  '........###.....',
]
const dagger = [
  '............###',
  '........####CW#',
  '.....###CWWCC#.',
  '.##.#CWWCCCc#..',
  '.#y#CWWCccu#...',
  '..#y#ccuu##....',
  '.#a#y###.......',
  '#a#.#y#........',
  '.#...##........',
]
const shoulder = [
  '..#.....#....',
  '..##...#w#...',
  '..#w###w#..##',
  '.#Wwwwww###w#',
  '#wsWWsswwws#.',
  '#ssssmmssm#..',
  '.#mmmmmbb#...',
  '..#######....',
]
const boots = ['..######.', '.#ywwwsm#', '.#oosssm#', '##mmmmm#.', '#wsmbbb#.', '#oo####..']
const cloth = {
  heavy: { w: '#b0c7e0', W: '#e7f3ff', s: '#6484ab', m: '#374966', b: '#2b2e49' },
  light: { w: '#85e0c5', W: '#d0f6d1', s: '#349589', m: '#275863', b: '#152b45' },
  death: { w: '#d69afd', W: '#f9d9ff', s: '#804ba2', m: '#4e3369', b: '#291e4a' },
}

function drawBlade(c, atlas, weapon, pose, now, dark = false) {
  c.save()
  c.translate(1133, 534)
  c.rotate(0.67 * pose.slice - 0.025)
  const length = dark || weapon ? 123 : 73
  const accent =
    weapon?.unique === 'hammer' || weapon?.unique === 'daggers'
      ? '#9cf8ff'
      : dark
        ? '#de8aff'
        : weapon?.unique === 'emberblade'
          ? '#ff9828'
          : '#fff0ce'
  if (pose.trail) arc(c, length, -0.47, 1, pose.trail, accent)
  if (dark) {
    c.rotate(0.33)
    c.scale(-1, 1)
    stamp(c, axe, -71, -98, 8)
  } else if (weapon?.unique === 'hammer') {
    c.rotate(-0.22)
    c.fillStyle = '#170f1d'
    c.fillRect(-12, -10, 142, 20)
    c.fillStyle = '#a46741'
    c.fillRect(-6, -5, 129, 10)
    c.rotate(-0.24)
    stamp(c, hammer, 58, -28, 7)
  } else if (weapon?.unique === 'daggers') {
    c.rotate(-0.46 + 0.39 * pose.cut)
    stamp(c, dagger, -5, -50, 7)
    c.rotate(0.69 - 0.88 * pose.cut)
    stamp(c, dagger, 0, -49, 7)
    if (pose.strike?.kind === 'crit' && pose.trail) arc(c, 106, -0.41, -1, pose.trail, accent)
  } else if (!weapon) {
    // A short ashwood practice blade until the first forge.
    stamp(c, dagger, -2, -42, 5, { W: '#efd499', C: '#b98555', c: '#895032', u: '#48272a' })
  } else {
    const ember = weapon.unique === 'emberblade' || /ember/i.test(weapon.name)
    if (ember) {
      c.shadowColor = '#ff7b18'
      c.shadowBlur = 14 + 4 * Math.sin(now / 95)
    } else {
      c.filter = 'grayscale(1) brightness(1.3)'
    }
    c.drawImage(atlas.blade, -6, -69, 128, 90)
  }
  c.restore()
}

// Curved streak anchored at the weapon's actual pivot, trailing behind its edge.
function arc(c, radius, angle, direction, amount, color) {
  c.save()
  c.fillStyle = color
  for (let i = 0; i < 24; i++) {
    const a = angle - direction * i * 0.056
    const x = Math.round((Math.cos(a) * radius) / 4) * 4
    const y = Math.round((Math.sin(a) * radius) / 4) * 4
    const opacity = (24 - i) / 24
    c.globalAlpha = amount * opacity * opacity
    c.fillRect(x - 7, y - 7, 15, 15)
    if (i < 12) {
      c.fillStyle = '#fffde1'
      c.fillRect(x, y, 9, 9)
      c.fillStyle = color
    }
  }
  c.restore()
}

function joint(c, x, y, angle) {
  c.translate(x, y)
  c.rotate(angle)
  c.translate(-x, -y)
}

const crimson = { W: '#ff7848', w: '#eb4626', s: '#be2817', m: '#831f1a', b: '#511223' }
const folds = [
  '..............########',
  '....#####...##WWwwwww#',
  '..##Wwwww###wwssssss##',
  '.#Wwwsssswwsssssmmm#..',
  '#wwssmmssssssmmm###...',
  '#ssmm##mmmmmmm##......',
  '####...#bbbbb#........',
  '......#ssmmmbb###.....',
  '.....#smmmbbb###......',
  '.....###mbbbb##.......',
  '........#bbb##........',
  '.........####.........',
]

// Each new column follows the previous fold; the collar stays fastened, while
// the two loose tails travel a little farther than the hem during a dash.
function cape(c, palette, pose, now) {
  const phase = now / 138
  for (let col = 0; col < 22; col++) {
    const d = (21 - col) / 21
    const wind = Math.sin(phase - d * 5.6) * 9 - 20 * pose.reach + 8 * pose.wind
    const y = 475 + Math.round((wind * d) / 3) * 3
    for (let row = 0; row < folds.length; row++) {
      const p = folds[row][col]
      if (p === '.') continue
      c.fillStyle = palette[p] || colors[p]
      c.fillRect(939 + 6 * col, y + row * 6, 6, 7)
    }
  }
}

export function knight(c, atlas, state, pose, now, dark = false) {
  const gear = dark ? {} : state.gear || {}
  const armor = gear.bodyArmor
  const { step, reach, wind, recoil, lift, recover, brace } = pose
  const breath = Math.round(1.3 * Math.sin(now / 257)) * 3

  // The planted leg resists the impulse; the leading knee lifts a beat earlier.
  c.save()
  joint(c, 1046, 551, 0.31 * reach - 0.19 * wind - 0.24 * recover)
  c.drawImage(atlas.knight, 44, 127, 85, 61, 983, 545, 85, 61)
  if (gear.boots) stamp(c, boots, 996, 562, 5, cloth[gear.boots.armorType])
  c.restore()
  c.save()
  joint(c, 1082, 550, -0.39 * step + 0.14 * wind + 0.21 * recoil)
  c.drawImage(atlas.knight, 125, 128, 78, 60, 1064, 546, 78, 60)
  if (gear.boots) stamp(c, boots, 1090, 560, 5, cloth[gear.boots.armorType])
  c.restore()

  c.save()
  c.translate(0, breath + 7 * wind + 3 * recoil)
  joint(c, 1064, 549, pose.tilt)
  // Under the arm, the breastplate must remain continuous when it swings.
  c.fillStyle = '#100f1a'
  c.fillRect(1030, 494, 70, 65)
  c.fillRect(1022, 519, 81, 27)
  c.fillStyle = '#454355'
  c.fillRect(1039, 504, 52, 32)
  c.fillStyle = '#1c202a'
  c.fillRect(1034, 521, 62, 19)
  c.drawImage(atlas.belt, 1036, 521)
  c.save()
  joint(c, 1078, 491, -0.78 * pose.tilt - 0.052 * wind)
  c.drawImage(atlas.helm, 1032, 418)
  if (gear.helmet?.unique === 'crown') {
    drawCrown(c, 1082, 391, 6, { y: '#cd7aff', Y: '#fdd0ff', o: '#7634aa' })
    if (pose.strike?.kind === 'crit' && pose.trail > 0) {
      c.fillStyle = '#fff1ff'
      c.fillRect(1037, 417, 90, 7)
      c.fillRect(1088, 462, 34, 11)
    }
  } else if (gear.helmet) {
    const plume = {
      light: { f: '#88ecc8', R: '#2da695', r: '#14696d' },
      death: { f: '#e7b6ff', R: '#a353c2', r: '#533066' },
    }
    stamp(c, diadem, 1001, 404, 6, plume[gear.helmet.armorType])
    c.fillStyle = '#efae54'
    c.fillRect(1074, 423, 12, 14)
  }
  if (dark) {
    c.fillStyle = '#ff3226'
    c.fillRect(1089, 462, 35, 8)
  }
  c.restore()
  cape(
    c,
    dark
      ? cloth.death
      : gear.coat || state.heroClass
        ? cloth[gear.coat?.armorType || armor?.armorType || 'heavy']
        : crimson,
    pose,
    now
  )

  // Shoulder, armored forearm and grip turn around different centers. The
  // forearm leads the blade on the upward stroke and brakes first on recoil.
  c.save()
  joint(c, 1053, 510, -0.2 * wind - 0.22 * reach - 0.12 * lift + 0.17 * recover)
  c.drawImage(atlas.arm, 0, 0, 55, 51, 1036, 495, 55, 51)
  if (armor) {
    const thorns = armor.unique === 'thornmail'
    if (thorns) {
      stamp(
        c,
        [
          '....#...#.......',
          '...#y#.#y#..#...',
          '...#Y##Yy###y#..',
          '...#oyoyoyyy#...',
          '..#RRoRRoRR#....',
          '.#Rrrrrrrr#.....',
          '#rrr###rr#......',
          '.##....##.......',
        ],
        991,
        455,
        5
      )
    }
    stamp(
      c,
      shoulder,
      1028,
      479,
      thorns ? 6 : 5,
      thorns ? { w: '#ffbf52', W: '#fff5aa', s: '#c0522e', m: '#842b29' } : cloth[armor.armorType]
    )
  }
  joint(c, 1080, 522, -0.17 * wind - 0.25 * lift + 0.1 * pose.cut)
  c.drawImage(atlas.arm, 42, 15, 62, 42, 1078, 510, 62, 42)
  drawBlade(c, atlas, gear.leftHand, pose, now, dark)
  c.restore()

  if (gear.rightHand) {
    c.translate(51 * brace - 13 * reach, -23 * brace)
    c.drawImage(atlas.shield, 1016, 500, 79, 78)
    if (gear.rightHand.tier !== 'D') {
      c.fillStyle = '#ffc854'
      c.fillRect(1051, 522, 9, 33)
      c.fillRect(1041, 531, 29, 8)
    }
  }
  c.restore()
}

const skeleton = [
  '..........########............',
  '........##WWWWWWww##..........',
  '.......#WwwWWWWwwwss#.........',
  '......#WWwwwwwwwwwss#.........',
  '......#WWwwwwwwwssssm#........',
  '......#w##www####wssm#........',
  '......###R###R###wssm#........',
  '......###r###rr##ssm#.........',
  '......#ww#swwwsswsm#..........',
  '......#ww#wwwws###............',
  '.......#w#w#ws#RRR###.........',
  '......##sssss#RRrrrrR####.....',
  '.....#r########rrrrrRRRRf#....',
  '......#RffRRRR#####trrr###....',
  '.....#w##rrrr#WWWws#..##......',
  '....#sw#.###wswwwss#..........',
  '...#sw#.#wwww##ssm#...........',
  '...#sw##sss#ws##ms#...........',
  '...#sw#####w#ss##ws#..........',
  '...#sw#.##swwss#.#sw#.........',
  '.##Wss###yawwww###sw#.........',
  '#Wwws##ttayttttt##ssw#........',
  '#sss#.#bb###bbbb#wwss#........',
  '.###..#wws#.##ws##ss#.........',
  '.....#sw#....#sw#.##..........',
  '....#Wsw#.....#sw#............',
  '....#sw#.......#sw#...........',
  '...#ws#........#Wss#..........',
  '..#www#........#ssw#..........',
  '.#Wwws#.......#wwws#..........',
  '.######......#Wwwss#..........',
  '.............#######..........',
]
const axe = [
  '...#####........',
  '..#WWwss##......',
  '.#Wwwwssm#......',
  '#Wwwswssm##.....',
  '#Wws##m#aa#.....',
  '#ws#..##ta#.....',
  '#s#....#ta#.....',
  '##.....#ta#.....',
  '.......#ta#.....',
  '.......#ta#.....',
  '.......#ta#.....',
  '.......#ta#.....',
  '.......#ta#.....',
  '.......#tt#.....',
  '........##......',
]
const bat = [
  '...##...........##...',
  '...#v#.........#v#...',
  '...#Vv##.....##vV#...',
  '...#Vbb######bbvV#...',
  '....#vmssmmmmbbv#....',
  '....#msmmmmmmmbb#....',
  '...#bmmmbbmmmbbbk#...',
  '...#bb##bb####bbk#...',
  '...#b#YY##yYY#bbk#...',
  '...#bbrrbbrrrbbkk#...',
  '....#bb######bkk#....',
  '.....#b#WrrW#kk#.....',
  '......##WrrW###......',
  '.......#brrbk#.......',
  '.......#bbkkk#.......',
  '.......#bkkk#........',
  '......#b##kk#........',
  '......#W#.#W#........',
  '.......#...#.........',
]
const wing = [
  '..........####',
  '........##bb##',
  '......##msm#.#',
  '....##msmv##.#',
  '...#msmvvm#..#',
  '..#msmvvvm##..',
  '.#msmvvvvmv#..',
  '#msmvvvvbmv#..',
  '#mmvvmvvbmbv#.',
  '#mmvvbvvbb#b#.',
  '#bmvmbvbb###b#',
  '#bmbmbbb#..###',
  '.#mmbbb#......',
  '.#bb###.......',
  '..#b#.........',
  '...##.........',
]
const zombie = [
  '..........########.....',
  '........##tttttaat##...',
  '.......#taaattttattb#..',
  '......#atttt##ttttbb#..',
  '......#tt##ggg#tttbb#..',
  '.......##GGgggg#tblh#..',
  '.......#gg#g##g##lhh#..',
  '.......##Y##YY#glGgh#..',
  '......#glggrrrglhlh#...',
  '......#Gggglglglhh#....',
  '.......#######glh#.....',
  '.......#W#Wrr#hh##.....',
  '.###...#llglh#mmss##...',
  '#Ggl#####hhh##smmmbm#..',
  '#glggggl##b##mmmbbbm#..',
  '.##hhhh#bbbb#smbbmm#...',
  '....#####mmm#bbmmv#....',
  '...#Ggl##mbb#gggl#.....',
  '...#gGggggggglglh#.....',
  '....##hhhhhhhlhh#......',
  '......######h###m#.....',
  '........#bbmbbmmb#.....',
  '........#bb#bb#bb#.....',
  '.......#lll#bb#lh#.....',
  '......#glh#..#glh#.....',
  '......#glh#...#glh#....',
  '.....#ath#....#ath#....',
  '...##aatb#...##ttb#....',
  '..#tttttb#..#aattt#....',
  '..########..#######....',
]
const dragon = [
  '..............##..##..............',
  '.............#W###w#..............',
  '............#Wss#w#.......####....',
  '...........#wss#ws#......#mbb#....',
  '.......#####ss#ss#......#mvv#.....',
  '.....##GGggglglh#......#mvvb#.....',
  '....#GGgggglllhh##....#mvvvb#.....',
  '...#ggg##lllgglllh#..#mvvmvb#.....',
  '..#llggyy##lggglh#.##mvvbmvv#.....',
  '.#Ggggggrr#gggllh##mvvmbbmvv#.....',
  '#GgggGGGggggglhh#mmvvmvbbmbb##....',
  '#gglgggllgglhhhl#bvvmbbb####b#....',
  '.######llllhhgllg#bmb###....##....',
  '..#Wrrr#####gglgll##..............',
  '..#Wrr#..#lgggllllh#..........##..',
  '...#ll###lgggghhgglh##.......#G#..',
  '....##..#ygGGgggggglhh##.....#g#..',
  '.......#yyggglllgGGglhhh#####gl#..',
  '.......#oyyllhhlgGgggllhhlggllh#..',
  '........#oyyohhgGGggggggggglhh#...',
  '.......#l#oohhlggglgggllhhhhh#....',
  '......#lllgghlggllhlhh#######.....',
  '......#gllhh##glhh####............',
  '.....#Wsw###.#glh#................',
  '.....####...#Wswl#................',
  '............######................',
]
const spider = [
  '.....##...........#######.....',
  '....#m#..........#mmsmmmb#....',
  '...#mb#....##...#msvvmmbbb#...',
  '...#mb#...#mb###msvvmvvmbb#...',
  '...#mb#..#mbmm#mmvmvvvmbbb#...',
  '....#m###mbmmbb#mmvmvmmmbk#...',
  '.....#b##bbmbbmbb#mmmmmmbk#...',
  '....##bbbbbbbmbbbb#bbbbbbk#...',
  '...#bv#vbR#Rbbmbbb#bbb#bbk#...',
  '...#b#Y##YY##bbkb#bb#bb###....',
  '....#RrrRrrr#bbk#bb#bb#mb#....',
  '.###b#b###bbkbk#mb#mbb#bmb#...',
  '#mm#b#W#r#W#kb#mb##mbb#.##b#..',
  '#b##b#s#r#s##bmb#.#bb#b#..#b#.',
  '#b##b#####.##mb#..#b#.#b#..#b#',
  '#b#.#b#.....#b#...#b#..#b#..##',
  '#b#..#b#....#b#...#b#...##....',
  '.##...##....##.....##.........',
]

// The inside edge of the wing follows the dragon's neck, with its hinge
// tucked under the scaled outline. The outer tip sweeps back before a bite.
const wingSeam = [34, 34, 23, 23, 23, 23, 22, 21, 19, 18, 17, 17, 17, 18]
const dragonWing = dragon.slice(0, 14).map((row, i) => '.'.repeat(wingSeam[i]) + row.slice(wingSeam[i]))
const dragonBody = dragon.map((row, i) => row.slice(0, wingSeam[i] ?? row.length))
const spiderBody = spider.slice(0, 14)
const spiderFeet = [0, 3, 11, 17, 21, 26].map((left, i) => {
  const right = [3, 11, 17, 21, 26, 30][i]
  return { left, rows: spider.slice(14).map((row) => row.slice(left, right)) }
})

function wings(c, t, paint) {
  c.save()
  c.translate(1422, 491)
  for (const side of [-1, 1]) {
    c.save()
    c.scale(side, 1)
    c.rotate(0.04 + Math.round(Math.sin(t / 85) * 3) / 7)
    stamp(c, wing, 19, -72, 6, paint)
    c.restore()
  }
  c.restore()
}

export function opponent(c, atlas, state, t, pose) {
  const name = state.enemyName || ''
  if (state.chest) {
    c.drawImage(atlas.chest, 1345, 457, 159, 145)
    stamp(
      c,
      [
        '....########....',
        '...#Yyyyyyyy#...',
        '..#Yyyooooyyy#..',
        '..#yy#....#yo#..',
        '..#yo#....#yo#..',
        '.##############.',
        '#YYyyyyyyyyyyyy#',
        '#Yyooo####oooyo#',
        '#Yooo######ooyo#',
        '#yyooo####ooooy#',
        '#yyoooo##ooooyy#',
        '.#yoooo##oooyo#.',
        '..#yyyyyyyyyy#..',
        '...##########...',
      ],
      1414,
      481,
      5
    )
    return
  }
  if (/skeleton|death lord/i.test(name)) {
    const lord = /lord/i.test(name)
    stamp(c, skeleton, 1343, 412, 6, lord ? { r: '#442670', R: '#9953d4', f: '#ec92ff' } : null)
    c.save()
    joint(c, 1356, 527, 0.51 * pose.wind - 1.51 * pose.cut)
    stamp(c, axe, 1304, 456, 6)
    c.restore()
    if (lord) drawCrown(c, 1432, 377, 5)
  } else if (/bat|alien|demon/i.test(name)) {
    c.save()
    c.translate(0, Math.round(Math.sin(t / 210) * 2) * 4)
    const red = /demon/i.test(name) ? { v: '#ef5d2b', m: '#a62521', V: '#ffd081', s: '#ffad58' } : null
    wings(c, t, red)
    stamp(c, bat, 1359, 421, 6, red)
    c.restore()
  } else if (/dragon|wyvern/i.test(name)) {
    const scales = /ancient|wyvern/i.test(name)
      ? { G: '#ffcc53', g: '#f55230', l: '#962a2c', h: '#5b2134', m: '#9a3540', v: '#ef563c' }
      : null
    c.save()
    joint(c, 1422, 501, Math.sin(t / 210) * 0.15 - pose.wind * 0.4 + pose.cut * 0.53)
    stamp(c, dragonWing, 1295, 423, 7, scales)
    c.restore()
    stamp(c, dragonBody, 1300, 421, 7, scales)
    if (pose.trail) {
      for (let i = 0; i < 11; i++) {
        c.fillStyle = ['#fa5826', '#ffab1e', '#fff6b4'][i % 3]
        const s = 6 + Math.round(15 * pose.trail * (1 - i / 11))
        c.fillRect(1321 - i * 10 * pose.trail, 510 + Math.sin(t / 54 + i) * 12, s, s)
      }
    }
  } else if (/zombie/i.test(name)) {
    stamp(c, zombie, 1329, 398, 7)
  } else if (/spider|scorpion/i.test(name)) {
    const gold = /scorpion/i.test(name)
    if (gold) {
      c.save()
      joint(c, 1508, 469, Math.sin(t / 215) * 0.09 + pose.wind * 0.38 - pose.cut * 0.92)
      stamp(
        c,
        [
          '...#####......',
          '..#yfyyf##....',
          '.#yyooooyf#...',
          '#yy#..##oyf#..',
          '#f#....##oyf#.',
          '#o#......#oy#.',
          '.##......#of#.',
          '........#oyf#.',
          '.......#oyf#..',
          '......#oyf#...',
        ],
        1439,
        396,
        8
      )
      c.restore()
    }
    const shell = gold ? { v: '#ffaa35', m: '#a85522', b: '#602627', s: '#ffdd93' } : null
    for (const [i, leg] of spiderFeet.entries()) {
      const stride = Math.sin(t / 104 + i * Math.PI) * 0.15 + pose.step * 0.46
      c.save()
      joint(c, 1314 + leg.left * 8, 569, stride)
      stamp(c, leg.rows, 1302 + leg.left * 8, 565, 8, shell)
      c.restore()
    }
    stamp(c, spiderBody, 1302, 457, 8, shell)
  } else if (/knight/i.test(name)) {
    c.save()
    c.translate(2495, 0)
    c.scale(-1, 1)
    knight(c, atlas, state, pose, t, true)
    c.restore()
  } else {
    goblin(c, atlas, state, t, pose)
  }
}

function goblin(c, atlas, state, now, pose) {
  const troll = /troll/i.test(state.enemyName)
  const { wind, reach, step, cut, recoil, heavy, trail } = pose
  const bob = Math.round(Math.sin(now / 189) * 1.4) * 3
  c.save()
  if (troll) c.filter = 'grayscale(.8) hue-rotate(150deg)'
  c.save()
  joint(c, 1413, 555, 0.4 * step - 0.17 * wind)
  c.drawImage(atlas.goblin, 51, 135, 82, 55, 1346, 550, 82, 55)
  c.restore()
  c.save()
  joint(c, 1438, 553, -0.44 * reach + 0.15 * wind)
  c.drawImage(atlas.goblin, 130, 135, 77, 55, 1425, 550, 77, 55)
  c.restore()

  c.translate(0, bob + 8 * wind)
  joint(c, 1421, 551, -pose.tilt)
  c.drawImage(atlas.goblin, 96, 75, 111, 79, 1391, 490, 111, 79)
  c.save()
  joint(c, 1397, 515, 0.25 * wind - 0.18 * recoil + 0.08 * cut)
  c.drawImage(atlas.goblinHead, 1351, 439)
  if (heavy) {
    drawCrown(c, 1409, 404, 6, troll ? { y: '#9db4cd', Y: '#bfe7f4', o: '#61779b' } : null)
    if (wind > 0.5) {
      c.fillStyle = '#fff1a7'
      c.fillRect(1394, 471, 15, 7)
      c.fillRect(1376, 473, 6, 6)
    }
  }
  c.restore()
  if (heavy) stamp(c, shoulder, 1433, 474, 5)
  c.save()
  joint(c, 1394, 521, 0.52 * wind + 0.2 * reach - 0.12 * cut)
  c.drawImage(atlas.goblin, 34, 80, 68, 34, 1329, 495, 68, 34)
  c.translate(1346, 509)
  c.rotate(0.38 * wind - 1.23 * cut + 0.15 * recoil)
  if (trail) arc(c, 91, -1.9, -1, trail, heavy ? '#ff5121' : '#edb071')
  if (heavy) {
    c.rotate(-0.31)
    stamp(c, axe, -57, -95, 7)
  } else c.drawImage(atlas.club, -50, -95)
  c.fillStyle = '#111317'
  c.fillRect(-15, -14, 33, 27)
  c.fillStyle = '#769239'
  c.fillRect(-10, -10, 23, 18)
  c.fillStyle = '#c6cf55'
  c.fillRect(-9, -9, 11, 8)
  c.restore()
  c.restore()
}
