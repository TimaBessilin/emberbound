// Keep the silhouettes of each school. Metal, fabric and trim are separate
// ramps so a new pair of boots cannot repaint a face or the weapon trail.
const materials = {
  heavy: ['#2f2e46', '#464967', '#737e96', '#b1bac9', '#eaddbc', '#fff6d2'],
  light: ['#132c3d', '#185360', '#22807b', '#54b7a9', '#96e8cd', '#ebffe3'],
  death: ['#301e49', '#542d72', '#794696', '#ad77ce', '#ecb8f0', '#fff2ff'],
}
const trim = {
  D: ['#834434', '#bf7050', '#ffb570'],
  C: ['#546175', '#8fa9bf', '#e5eeff'],
  B: ['#28599a', '#539eff', '#caf8ff'],
  A: ['#7d3684', '#ce6ae2', '#ffe1ff'],
  S: ['#a44d24', '#ffae38', '#fff9b6'],
}
const ramps = {
  cinder: ['vbaslw', 'pmrRhY', 'oyY'],
  kestrel: ['bmasdl', 'uvjnce', 'rgy'],
  bastion: ['kdmsci', 'uvprhl', 'ogy'],
  vesper: ['zvnpuL', 'zvnpul', 'agy'],
}
function dye(palette, glyphs, values) {
  for (let i = 0; i < glyphs.length; i++) if (palette[glyphs[i]]) palette[glyphs[i]] = values[i]
}
function spark(item) {
  const rune = { might: '#ff993b', vigor: '#fb5897', haste: '#91ffed' }[item?.affix?.id]
  const color = item?.enchantment?.color || rune
  // The same ink can reach a portrait SVG. Only accept six-digit swatches.
  return typeof color === 'string' && /^#[0-9a-f]{6}$/i.test(color) ? color : undefined
}
function material(original, who, item, cloth = false) {
  if (!item) return original
  const palette = { ...original }
  const [steel, silk, brass] = ramps[who]
  const shades = materials[item.armorType] || materials.heavy
  if (cloth && item.armorType === 'heavy' && (who === 'cinder' || who === 'bastion')) {
    // Keep the cadet's crimson and the sentinel's wine under heavy mail.
    dye(
      palette,
      silk,
      who === 'cinder'
        ? ['#45152d', '#751e38', '#9d2d39', '#d34532', '#ff9755', '#ffdb85']
        : ['#271934', '#482456', '#73326a', '#9f417e', '#ee7a72', '#ffc78a']
    )
  } else dye(palette, cloth ? silk : steel, shades)
  dye(palette, brass, trim[item.tier] || trim.D)
  if (who === 'vesper' && !cloth && item.armorType !== 'death') dye(palette, 'bsdw', shades.slice(1, 5))
  if (cloth) palette[silk[4]] = (trim[item.tier] || trim.D)[1]
  if (spark(item)) palette[cloth ? silk[4] : brass[2]] = spark(item)
  return palette
}

const shapes = {
  shield: [
    '.....###.....',
    '..###yyy###..',
    '##yyydddyyy##',
    '#yydslllssdy#',
    '#yddswllssdy#',
    '#ydssllsssdy#',
    '#ydssaGassdy#',
    '#ydssGYGssdy#',
    '.ydssaGassdy.',
    '.ydssssssbdy.',
    '.#ydbsssbdy#.',
    '..#ydbbbdy#..',
    '...#ydddy#...',
    '....#yyy#....',
    '.....###.....',
  ],
  bag: [
    '..######..',
    '.#arggra#.',
    '##########',
    '#rdryrrra#',
    '#arrgrraa#',
    '#abdydaba#',
    '#abbgbbba#',
    '#arrrrraa#',
    '.########.',
  ],
  crown: [
    '........y........',
    '#......#Y#......#',
    'y#..#.kyYyk.#..#y',
    'gy##y#yylyy#y##yg',
    '#gyyyldllldlyyyg#',
    '.#gyglplplplgyg#.',
    '..#gggylYlyggg#..',
    '...###########...',
  ],
  thorns: [
    '.....w....',
    '..l..sl..w',
    '..sw.wa.wa',
    '..sawlaaa.',
    'w.baaaraa.',
    'llarrhra..',
    '.bsrraab..',
    '..bbbbb...',
  ],
}
const dark = '#100f20'
const basic = {
  '#': dark,
  k: dark,
  a: '#512b34',
  b: '#341e2a',
  r: '#975039',
  g: '#e49a47',
  y: '#ffd27b',
  Y: '#fffbd0',
  w: '#ffefe0',
  d: '#693449',
  l: '#ffc6ff',
  p: '#af49dc',
  s: '#9f99af',
  h: '#ff5352',
}
const edge = {
  hammer: ['#185586', '#2aabc5', '#b0ffff'],
  maul: ['#795039', '#b89171', '#ffdf89'],
  spear: ['#a34b27', '#ffa944', '#fffacd'],
  bloodaxe: ['#821731', '#df3342', '#ff9874'],
  daggers: ['#237783', '#65dccb', '#eaffdc'],
  emberblade: ['#e0371a', '#ff8a20', '#fff491'],
}

// The weapon is built in hand coordinates. No resampling or interpolated
// rotation. Shorter handles leave room for a wide axe head in the backswing.
function weapon(p, hand, x, y, angle, who, i) {
  const id = hand?.unique || 'sword'
  const rank = hand?.tier || 'D'
  const [deep, mid, bright] = edge[id] || trim[rank] || trim.D
  const hot = spark(hand) || bright
  const dx = Math.cos(angle),
    dy = Math.sin(angle)
  const at = (u, v = 0) => [x + Math.round(dx * u - dy * v), y + Math.round(dy * u + dx * v)]
  const line = (c, u, v, a, b) => p.line(...at(u, v), ...at(a, b), c)
  const poly = (c, ...points) =>
    p.poly(
      points.map(([u, v]) => at(u, v)),
      c
    )
  const thick = ['maul', 'hammer', 'bloodaxe'].includes(id)
  const heavy = who === 'bastion'
  const reach = heavy ? 22 : who === 'kestrel' && x < 23 ? 17 : 19
  const end = thick
    ? reach - 2
    : id === 'spear'
      ? Math.min(24, reach + 4, y)
      : id === 'daggers'
        ? 15
        : id === 'emberblade'
          ? reach + 1
          : hand
            ? Math.min(reach + 1, reach - 3 + 'DCBAS'.indexOf(rank))
            : 15
  const wood = thick || id === 'spear'
  const start = wood ? -7 : -4
  for (let j = -2; j <= 2; j++) line(dark, start, j, wood ? end - 4 : Math.max(4, end - 6), j)
  line('#8c4530', start, 0, end - 4, 0)
  line('#df9740', start, -1, end - 4, -1)
  line(mid, start, -1, start, 1)
  if (thick) {
    const h = end - 1
    if (id === 'bloodaxe') {
      poly(
        dark,
        [h - 3, -6],
        [h + 1, -4],
        [h + 4, -9],
        [h + 6, -5],
        [h + 6, 4],
        [h + 4, 8],
        [h + 1, 5],
        [h - 4, 6],
        [h - 2, 1],
        [h - 4, -3]
      )
      poly(
        deep,
        [h - 2, -4],
        [h + 2, -3],
        [h + 4, -6],
        [h + 5, -3],
        [h + 5, 4],
        [h + 4, 6],
        [h + 2, 4],
        [h - 2, 5],
        [h, 2]
      )
      poly(mid, [h + 4, -6], [h + 5, -3], [h + 5, 4], [h + 4, 6], [h + 2, 3], [h + 3, -3])
      line('#ffdeaf', h + 5, -3, h + 5, 3)
      line(bright, h + 4, -6, h + 5, -3)
    } else {
      const r = id === 'maul' ? 8 : 6
      poly(dark, [h - 5, -r], [h + 5, -r], [h + 5, r], [h - 5, r])
      poly(deep, [h - 4, -r + 1], [h + 4, -r + 1], [h + 4, r - 1], [h - 4, r - 1])
      for (const sign of [-1, 1]) {
        poly(mid, [h - 4, sign * (r - 1)], [h - 2, sign * 2], [h + 2, sign * 2], [h + 4, sign * (r - 1)])
        line(bright, h - 4, sign * (r - 1), h + 4, sign * (r - 1))
        line(dark, h - 3, sign * 3, h + 3, sign * 3)
        if (id === 'hammer')
          poly(bright, [h - 2, sign * (r - 1)], [h + 1, sign * (r + 2)], [h + 1, sign * (r - 1)])
      }
      line(mid, h + 4, -r + 2, h + 4, r - 2)
    }
    poly(dark, [h - 3, 0], [h, -3], [h + 3, 0], [h, 3])
    poly('#e6a345', [h - 2, 0], [h, -2], [h + 2, 0], [h, 2])
    p.dot(...at(h), hot)
  } else if (id === 'spear') {
    poly(dark, [end - 12, 0], [end - 8, -4], [end, 0], [end - 8, 4])
    poly(mid, [end - 11, 0], [end - 8, -3], [end - 1, 0], [end - 8, 3])
    if (who === 'vesper') {
      poly(dark, [end - 9, 1], [end - 5, 2], [end - 6, 8], [end - 10, 12], [end - 8, 6])
      poly('#2be6b4', [end - 8, 2], [end - 6, 3], [end - 7, 8], [end - 9, 10])
      line('#baffd7', end - 6, 3, end - 7, 7)
    }
    line(bright, end - 9, -1, end - 1, 0)
    line(deep, end - 8, 1, end - 3, 0)
    line('#fffdda', end - 12, -2, end - 12, 2)
    poly('#be3645', [end - 12, 1], [end - 10, 2], [end - 14, 6], [end - 13, 2])
  } else {
    const flame = id === 'emberblade'
    const width = id === 'daggers' ? 2 : 3
    poly(dark, [3, -width], [end - 5, -width], [end, 0], [end - 5, width], [3, width])
    poly(
      flame ? mid : deep,
      [4, 1 - width],
      [end - 6, 1 - width],
      [end - 1, 0],
      [end - 6, width - 1],
      [4, width - 1]
    )
    line(flame ? bright : '#ced8ea', 4, -1, end - 4, -1)
    line(flame ? '#fffad2' : mid, 5, 0, end - 2, 0)
    line(flame ? '#ffda54' : '#fff8e7', end - 6, -1, end - 1, 0)
    if (flame) {
      line(mid, 6, -3, 12, -3)
      p.dot(...at(9 + (i % 5), -4), bright)
      p.dot(...at(14, -3), mid)
    }
    line(dark, 3, -5, 3, 5)
    line('#ba702b', 4, -4, 4, 4)
    line('#fbd67a', 5, -4, 5, 4)
    p.dot(...at(4, 0), hot)
  }
  if (hand?.enchantment || hand?.affix) {
    const color = spark(hand) || '#97fcff'
    const a = 8 + (i % 5)
    line(color, a, -2, a + 1, -3)
    p.dot(...at(a + 2, -5), color)
  }
}

export function equipment(p, who, gear, palette, i) {
  const { helmet, bodyArmor, coat, boots, ring, bag, leftHand, rightHand } = gear
  const tint = (item) => {
    const [dark, mid, bright] = trim[item?.tier] || trim.D
    return [dark, mid, spark(item) || bright]
  }
  return {
    shield: rightHand,
    armed: !!leftHand,
    wideHead: ['maul', 'hammer', 'bloodaxe'].includes(leftHand?.unique),
    guard: material(palette, who, rightHand),
    boots: material(palette, who, boots),
    helm: material(palette, who, helmet),
    coat: material(palette, who, coat, true),
    body: material(palette, who, bodyArmor),
    buckle(x, y) {
      if (!boots) return
      const [dark, mid, bright] = tint(boots)
      p.line(x - 2, y + 1, x + 2, y + 1, dark)
      p.line(x - 2, y, x + 2, y, mid)
      p.dot(x + 1, y, bright)
    },
    crown(x, y) {
      if (!helmet) return
      if (helmet.unique === 'crown') {
        p.stamp(x - 8, y - 4, shapes.crown, basic)
        return
      }
      const [rim, gold, gem] = tint(helmet)
      p.line(x - 5, y + 3, x + 4, y + 3, rim)
      p.line(x - 4, y + 2, x + 3, y + 2, gold)
      p.stamp(x - 2, y, ['..k..', '.kgk.', 'kgYgk', '.kgk.', '..k..'], { ...basic, g: gold, Y: gem })
    },
    pack(x, y) {
      if (bag)
        p.stamp(x - 5, y - 4, shapes.bag, { ...basic, r: tint(bag)[0], g: tint(bag)[1], y: tint(bag)[2] })
    },
    spikes(x, y) {
      if (bodyArmor?.unique === 'thornmail') p.stamp(x - 5, y - 6, shapes.thorns, basic)
    },
    ring(x, y) {
      if (!ring) return
      const [a, b, d] = tint(ring)
      p.stamp(x - 3, y - 1, ['.aaa.', 'abYba', '.aba.'], { a, b, Y: d })
    },
    offhand(x, y) {
      if (leftHand?.unique === 'daggers') {
        const handY = y
        y += 3
        p.poly(
          [
            [x - 1, y - 2],
            [x - 3, y + 2],
            [x - 15, y - 6],
            [x - 6, y - 5],
          ],
          dark
        )
        p.line(x - 4, y - 1, x - 13, y - 5, '#a3ffee')
        p.line(x - 4, y - 2, x - 12, y - 5, '#36bbb1')
        p.line(x - 3, y - 4, x - 6, y + 1, '#ffcb68')
        y = handY
      }
      if (rightHand && who !== 'cinder') {
        const [d, yellow, gem] = tint(rightHand)
        p.stamp(x - 6, y - 6, shapes.shield, {
          ...basic,
          d: '#432727',
          s: '#4c5479',
          l: '#a4b4c4',
          b: d,
          y: yellow,
          G: gem,
        })
        if (rightHand.tier === 'S') p.line(x - 2, y - 4, x + 2, y - 4, gem)
      }
    },
    weapon(x, y, angle) {
      if (!leftHand && who !== 'cinder') return false
      if (who === 'cinder' && leftHand?.unique === 'emberblade' && !leftHand.enchantment && !leftHand.affix)
        return false
      if (who === 'bastion' && leftHand?.unique === 'maul' && !leftHand.enchantment && !leftHand.affix)
        return false
      weapon(p, leftHand, x, y, angle, who, i)
      return true
    },
  }
}
