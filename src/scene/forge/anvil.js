import { paintItem } from '../../ui/armory.js'
import { bench } from '../workshop.js'
const steel = ['#2e273a', '#594961', '#8d7a89', '#e2ab89', '#ffdb98']
const inlay = ['#602733', '#a84424', '#ec802e', '#ffcb5a', '#fff7ba']

// A forged double horn seated in iron straps on a split oak block.
// All levels retain the same working surface and hammer contact point.
export function drawAnvil(c, level) {
  const { b, line, poly, plate } = bench(c, 1)
  const [dark, low, mid, lit, edge] = level === 3 ? inlay : steel
  poly('#331d22', 113, 96, 118, 94, 134, 94, 137, 97, 138, 103, 132, 105, 113, 104)
  for (const x of [114, 118, 121, 125, 130, 134]) {
    b('#793221', x, 97, 3, 7)
    b('#be5629', x, 97, 1, x % 2 ? 4 : 6)
  }
  line('#421f20', 114, 103, 119, 102, 117, 101)
  line('#292136', 112, 98, 124, 99, 137, 98)
  line('#c57643', 112, 97, 124, 98, 137, 97)
  for (const x of [115, 124, 134]) b('#ffd684', x, 98)
  plate()
  poly(
    '#312336',
    108,
    82,
    141,
    82,
    137,
    86,
    131,
    88,
    130,
    92,
    136,
    95,
    136,
    96,
    115,
    96,
    120,
    92,
    119,
    89,
    115,
    87,
    111,
    87
  )
  poly('#63556e', 110, 84, 135, 84, 131, 87, 125, 88, 119, 88, 116, 86, 112, 86)
  poly('#49405c', 121, 88, 129, 88, 127, 92, 132, 94, 119, 94, 122, 92)
  poly('#998291', 118, 86, 123, 87, 122, 92, 119, 94, 121, 91)
  line('#e5af80', 111, 85, 117, 86, 120, 88, 121, 90)
  line('#84718c', 134, 86, 138, 84, 140, 82)
  b('#988799', 116, 95, 19)
  b('#ffce80', 116, 95, 6)
  line('#413246', 110, 83, 139, 83)
  b('#de9982', 108, 82, 33)
  b('#ffe5a5', 109, 82, 18)
  b('#fff1d0', 118, 82, 8)
  b('#ffc160', 132, 82, 4)
  b('#f8cd89', 110, 83, 5)
  b('#b0745e', 118, 84, 7)
  b('#605775', 132, 84, 4)
  if (level >= 2) {
    line(mid, 119, 94, 122, 92, 123, 88, 118, 86)
    line(low, 132, 94, 129, 92, 128, 89, 134, 86)
    b(mid, 118, 95, 16)
    b(edge, 118, 95, 5)
    poly(dark, 125, 86, 129, 90, 125, 94, 121, 90)
    poly(mid, 125, 87, 128, 90, 125, 93, 122, 90)
    line(lit, 122, 90, 125, 87, 127, 89)
    b(dark, 124, 89, 3, 3)
    b(level === 3 ? '#ff711c' : '#429598', 125, 89, 1, 3)
    b(level === 3 ? '#ffef86' : '#88fbd0', 125, 90)
    b(lit, 114, 84, 2)
    b(lit, 136, 84, 2)
  }
  if (level === 3) {
    line(edge, 113, 85, 121, 85, 124, 87)
    line(mid, 127, 87, 131, 85, 136, 85)
    for (const x of [115, 134]) {
      b(low, x, 96, 2, 8)
      b(mid, x, 96, 1, 7)
      b(lit, x, 97, 1, 2)
    }
  }
  plate()
}

const lava = ['#481331', '#b72919', '#ff7219', '#ffcb29', '#fff9a0']
const frost = ['#142349', '#30487f', '#479ed2', '#85f9fa', '#edffff']
const sky = ['#123d4a', '#156577', '#48cdac', '#b5fff0', '#fcffd4']
const ramp = (x) => Math.max(0, Math.min(1, x))
// The anvil uses the same 24-pixel item the player will see in Gear.
const items = new Map()
function prize(recipe) {
  if (!items.has(recipe)) {
    const tile = document.createElement('canvas')
    tile.width = 36
    tile.height = 40
    paintItem(tile.getContext('2d'), recipe)
    items.set(recipe, tile)
  }
  return items.get(recipe)
}
export function drawBillet(c, pose, recipe) {
  const { b, line, plate, glow } = bench(c, 1)
  const { clip, phase, contact } = pose
  const finishing = clip === 'finish' && recipe != null
  const after = Number.isFinite(contact)
  const length =
    clip === 'idle' ? 14 : clip === 'work' ? (after ? 19 : 14) : clip === 'heavy' ? (after ? 23 : 19) : 23
  const palette = recipe === 'hammer' ? frost : recipe === 'daggers' ? sky : lava
  const colors = (clip === 'heavy' && after) || finishing ? palette : lava
  const flash = 1 - ramp(contact / 270)
  if (!finishing || phase < 185 || phase > 1060) {
    b(colors[1], 115, 79, length, 3)
    b(colors[2], 115, 79, length - 1, 2)
    b(colors[3], 117, 79, length - 4)
    b(colors[4], 119, 79, Math.round(6 + 4 * flash))
    b(colors[1], 115, 81, 3)
    if (length > 15) line(colors[3], 127, 81, 113 + length, 80)
    plate(null)
    if (clip !== 'idle') glow(124, 80, 14, colors[2] + '66')
    return
  }
  const t = ramp((phase - 185) / 205)
  // Keep the second dagger clear of the finished swords on the back wall.
  const x = 124 + Math.round(t * (recipe === 'daggers' ? -3 : 0)),
    y = 80 - Math.round(20 * (1 - (1 - t) ** 3))
  const out = ramp((phase - 872) / 170)
  c.save()
  c.globalAlpha = 1 - out
  const halo = c.createRadialGradient(x, y - 6, 1, x, y - 6, 26)
  halo.addColorStop(0, palette[2] + 'b8')
  halo.addColorStop(1, palette[1] + '00')
  c.fillStyle = halo
  c.fillRect(x - 26, y - 32, 52, 52)
  if (t < 0.55) {
    b(palette[3], 116, 79 - Math.round(t * 40), 20, 3)
    b('#fffbe4', 124, 54, 2, 28)
  } else c.drawImage(prize(recipe), x - 18, y - 27)
  for (let i = 0; i < 10; i++) {
    const a = i * 2.4
    const r = 9 + ((phase / 23 + i * 11) % 17)
    const u = Math.round(x + r * Math.sin(a)),
      v = Math.round(y - 7 + r * Math.cos(a))
    const sparkle = Math.cos(phase / 65 + i * 2) > 0.68
    b(palette[3], u, v)
    if (sparkle) {
      b(palette[4], u - 1, v, 3)
      b(palette[4], u, v - 1, 1, 3)
    }
  }
  plate(null)
  c.restore()
}
