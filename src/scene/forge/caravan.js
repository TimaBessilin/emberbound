// A road forge on the original five-unit stage grid. Paint the timber and
// equipment once. Only suspended pieces, fabric and the whetstone move.
import { bench, timber, stack, canopy, hearth, wheel, chests } from '../workshop.js'

const brass = ['#54303a', '#9d4f26', '#ed993e', '#ffdd81']
const iron = ['#292232', '#514257', '#927786', '#ddbdac']
const { sin, cos, round, PI } = Math

function oak({ b, line, poly, plate, rand }, level) {
  // Soot-stained oak gives the copper hair and hammer a quieter backdrop.
  for (let x = 94; x < 174; x += 8) {
    b(x < 134 ? '#311c28' : '#542527', x, 32, 8, 58)
    b(x < 134 ? '#201621' : '#39202a', x, 32, 1, 58)
    b(x < 134 ? '#4d2525' : '#793125', x + 1, 39, 1, 48)
    b('#211622', x, 32, 8, 7)
    b('#251925', x, 87, 8, 4)
    for (let j = 0; j < 6; j++) {
      b(x < 134 ? '#412129' : '#622a26', x + 2 + rand(5), 42 + rand(38), 1, 2 + rand(5))
    }
  }
  line('#784024', 96, 90, 173, 90)
  for (let i = 0; i < 2; i++) {
    line(i ? '#6a3227' : '#291827', 121, 32 + i, 137, 48 + i)
    line(i ? '#321e26' : '#964627', 172, 32 + i, 162, 42 + i)
  }
  poly('#693222', 92, 29, 164, 25, 176, 34, 177, 39, 161, 32, 93, 37)
  line('#b65929', 93, 34, 163, 30, 175, 36)
  line('#351a20', 93, 36, 163, 32, 175, 38)
  for (const x of [98, 111, 122, 143, 161, 175]) {
    const y = x === 175 ? 36 : 34 - Math.floor((x - 94) / 14)
    b('#3e2024', x, y, 2, 2)
    b('#fd9844', x, y)
  }
  plate(null)
  // New bronze shoes support the floor as the wagon gets heavier.
  if (level > 1) {
    for (let i = 0; i < 3; i++) {
      const x = 113 + i * 4,
        y = 103 + i * 5
      b('#692e24', x + 6, y + 4, 3, 4)
      line('#ffba56', x + 6, y + 4, x + 8, y + 4, x + 8, y + 7)
      b('#ffd586', x + 6, y + 5)
      line('#a3582b', x + 24, y + 2, x + 26, y + 1, x + 26, y + 4)
    }
    for (const [x, y] of [
      [87, 109],
      [160, 98],
      [172, 96],
    ]) {
      b('#321f2a', x, y, 7, 5)
      b('#a55938', x + 1, y, 5, 4)
      b('#e89646', x + 1, y, 2, 4)
      b('#ffd284', x + 2, y + 1, 2)
    }
    plate(null)
  }
}

function canvasTrim({ b, line, poly, plate }, level) {
  line('#7fa19a', 11, 55, 16, 41, 22, 34, 32, 28, 48, 22, 57, 21)
  line('#97b2a3', 86, 18, 102, 14, 112, 17, 132, 13, 158, 10, 166, 11, 173, 14)
  line('#162839', 12, 64, 20, 66, 42, 70, 49, 68)
  line('#37717b', 12, 63, 20, 65, 42, 69, 49, 67)
  line('#163b4f', 11, 69, 17, 68, 28, 71, 45, 74, 50, 72)
  for (const x of [15, 22, 25, 28, 45, 48]) b('#deb374', x, 62 + round(x / 7), 2)
  poly('#224855', 23, 42, 27, 36, 40, 29, 33, 35)
  line('#477f86', 26, 39, 33, 34)
  // Hand-stitched patch.
  poly('#1b3f4c', 14, 57, 16, 47, 25, 49, 22, 58)
  line('#77918b', 16, 47, 25, 49)
  poly('#416b70', 16, 55, 17, 49, 23, 50, 21, 56)
  for (const [x, y] of [
    [16, 47],
    [19, 48],
    [23, 49],
    [15, 54],
    [20, 56],
  ])
    b('#dcab6d', x, y - 1, 1, 3)
  for (const [x, y] of [
    [89, 23],
    [125, 20],
    [158, 18],
  ]) {
    line('#285965', x - 1, y + 2, x + 5, y - 1, x + 10, y - 1)
    line('#46828a', x, y, x + 5, y - 2, x + 10, y - 2)
  }
  plate(null)
  if (level === 1) return
  // A wooden roof rack, bedroll and tightly lashed travel trunk.
  poly('#633028', 21, 28, 57, 15, 61, 18, 24, 31)
  line('#e9934c', 21, 28, 56, 16)
  poly('#502633', 34, 17, 51, 12, 58, 14, 58, 19, 32, 25)
  line('#ab5533', 37, 18, 55, 13, 57, 15)
  line('#bd7044', 39, 20, 58, 15)
  b('#ae6c41', 50, 16, 3, 5)
  b('#ffbe72', 51, 18, 2, 2)
  plate()
  poly('#872c2b', 18, 22, 35, 16, 41, 18, 41, 24, 22, 31, 17, 28)
  line('#ff9961', 19, 22, 36, 16, 40, 18)
  line('#c14c36', 23, 23, 40, 18)
  line('#531e2b', 24, 29, 40, 23)
  for (const x of [26, 35]) {
    const y = x === 26 ? 20 : 17
    line('#51212a', x, y, x + 2, y + 2, x + 2, y + 8)
    line('#f4b767', x + 1, y - 1, x + 3, y + 1, x + 3, y + 7)
  }
  poly('#571d2a', 17, 24, 19, 22, 23, 22, 25, 25, 23, 29, 19, 30, 17, 28)
  line('#ed7550', 18, 27, 18, 24, 20, 23, 22, 23, 24, 25, 23, 28, 20, 28, 20, 25, 22, 25, 22, 26)
  plate()
  // Copper flue straps.
  for (const y of [14, 20]) {
    line('#8b462e', 67, y, 77, y + 3, 86, y)
    line('#ffa254', 67, y + 1, 77, y + 4, 86, y + 1)
    b('#ffde9a', 77, y + 2, 2, 3)
  }
  plate('#392130')
  if (level !== 3) return
  for (const [x, y] of [
    [63, 29],
    [105, 16],
    [141, 12],
    [164, 12],
  ]) {
    const dir = x === 63 ? -1 : 1
    const strap = (color, n) =>
      line(color, x + n, y, x + n + dir * 6, y + 2, x + n + dir * 10, y + 7, x + n + dir * 11, y + 12)
    strap('#47273a', -2)
    strap('#783224', -1)
    strap('#df802e', 0)
    strap('#ffce75', 1)
    strap('#c16725', 2)
    b('#ffeab0', x + dir * 6, y + 2, 2)
  }
  poly('#272435', 67, 8, 65, 4, 69, 6, 72, 5, 77, 2, 81, 5, 85, 6, 89, 4, 87, 8, 78, 11)
  line('#c06833', 65, 4, 70, 8, 78, 10, 85, 8, 89, 4)
  line('#ffcc6c', 66, 4, 71, 7, 78, 9, 85, 7, 88, 4)
  b('#100e19', 72, 7, 11)
  b('#5b2538', 75, 8, 6)
  b('#ff9445', 75, 9, 5)
  b('#fdba55', 77, 4, 2)
  plate()
  // Upright for a forked guild pennant.
  b('#5b2d26', 57, 5, 3, 18)
  b('#f2aa56', 58, 6, 1, 17)
  poly('#a64a26', 56, 5, 58, 2, 60, 5, 58, 7)
  b('#fff1aa', 58, 3, 1, 3)
  plate()
}

function hanger({ b, line, plate }, x, y, level) {
  const pal = level > 1 ? brass : iron
  line(pal[1], x, y, x + 6, y, x + 12, y + 5, x + 12, y + 14)
  line(pal[2], x, y - 1, x + 7, y - 1, x + 13, y + 5, x + 13, y + 14)
  line(pal[0], x + 3, y + 1, x + 7, y + 5, x + 11, y + 7)
  b(pal[3], x, y - 1, 4)
  b('#d98950', x + 11, y + 12, 2, 4)
  plate()
}
function counter({ b, oval, line, poly, plate }, level) {
  // Wall rail with a commissioned blade and a pair of crossed pincers.
  b('#311c23', 141, 43, 30, 5)
  b('#b55c26', 141, 43, 29, 3)
  b('#e99143', 141, 43, 28)
  for (const x of [144, 151, 159, 167]) b('#683533', x, 44, 2, 2)
  plate()
  for (const x of level === 1 ? [151] : [150, 157]) {
    const y = x === 157 ? 39 : 35
    const p = level === 3 ? brass : iron
    b('#6b2430', x - 1, y, 3, 10)
    b('#ed7b42', x, y + 2, 1, 6)
    b(p[2], x - 1, y, 3, 2)
    b(p[3], x, y)
    b('#635873', x - 2, y + 10, 5, 15)
    b('#b7acb3', x - 2, y + 10, 2, 16)
    b('#ffe4be', x - 2, y + 12, 1, 12)
    b('#958997', x, y + 12, 1, 14)
    b('#514666', x + 1, y + 12, 1, 14)
    poly('#bfb3ac', x - 2, y + 24, x + 2, y + 24, x, y + 27)
    if (level === 3) b('#86dee0', x, y + 12, 1, 9)
    line(p[2], x - 4, y + 8, x - 3, y + 9, x + 3, y + 9, x + 4, y + 8)
    b(p[3], x - 3, y + 9, 6)
    b(p[1], x - 2, y + 10, 5)
    b('#ffcc61', x - 1, y + 8, 3, 3)
    b(level === 3 ? '#e94228' : '#994536', x, y + 9)
    plate()
  }
  // Water trough and stool for a quick tea break.
  b('#56282a', 164, 80, 13, 11)
  for (const x of [164, 168, 172, 176]) b('#c35c2d', x, 82, 1, 9)
  for (const y of [81, 89]) {
    b('#574554', 163, y, 15, 2)
    b('#d19d75', 164, y, 12)
  }
  oval('#ad6b48', 170, 80, 7, 2)
  oval('#18373c', 170, 80, 6, 1)
  b('#80beb2', 166, 80, 6)
  plate()
  for (const x of [148, 160]) {
    b('#773322', x, 79, 3, 13)
    b('#ca612b', x, 79, 1, 12)
  }
  b('#984727', 149, 86, 13, 2)
  b('#b5592b', 146, 76, 19, 5)
  b('#ffc15e', 146, 76, 18)
  b('#e1833f', 146, 77, 16, 2)
  plate()
  if (level === 1) {
    b('#b28a7a', 154, 69, 5, 7)
    b('#ffe0a8', 154, 69, 4)
    b('#edc898', 154, 70, 1, 5)
    line('#ab8070', 159, 70, 161, 70, 161, 73, 159, 73)
    plate()
  } else {
    b('#352431', 150, 68, 11, 8)
    line('#92727a', 150, 73, 153, 68, 158, 68, 161, 74)
    b('#713228', 154, 71, 3, 6)
    plate()
  }
}

// The wheel hub and box clasps carry the same maker's mark as the pennant.
function guildMetal({ b, poly, oval, line, plate }) {
  for (const angle of [0, PI / 2, PI, (3 * PI) / 2]) {
    const x = 34 + round(14 * cos(angle)),
      y = 101 + round(19 * sin(angle))
    oval('#6d3431', x, y, 2, 2)
    b('#d47b30', x - 1, y - 1, 3, 3)
    b('#ffda71', x - 1, y - 1, 3)
    b('#ffed9d', x, y)
  }
  plate()
  poly('#54202a', 34, 92, 38, 98, 42, 101, 38, 104, 34, 110, 30, 104, 26, 101, 30, 98)
  poly('#ca6729', 34, 93, 38, 99, 41, 101, 37, 103, 34, 108, 31, 103, 27, 101, 31, 99)
  line('#ffcf6d', 27, 101, 31, 99, 34, 94, 37, 99, 41, 101)
  poly('#353049', 34, 96, 38, 101, 34, 106, 30, 101)
  poly('#188189', 34, 98, 36, 101, 34, 104, 32, 101)
  b('#8df8db', 33, 100, 2, 2)
  b('#f6fff4', 34, 99)
  plate()
  for (const [x, y] of [
    [59, 88],
    [72, 88],
    [57, 102],
    [79, 102],
  ]) {
    b('#7e4326', x, y, 4, 4)
    b('#e9973f', x, y, 4)
    b('#ffd388', x, y, 1, 3)
  }
  b('#492337', 69, 106, 8, 8)
  b('#dd7c2a', 70, 106, 6, 7)
  b('#ffc661', 70, 106, 6)
  b('#ffe689', 70, 107, 1, 5)
  b('#461a23', 72, 108, 2, 2)
  b('#461a23', 73, 110, 1, 2)
  plate(null)
  // A brass brow above the arch and a dark copper flue.
  line('#5b2130', 58, 61, 68, 45, 88, 45, 96, 55)
  line('#ba612b', 59, 61, 69, 45, 87, 45, 96, 56)
  line('#ffd072', 59, 60, 68, 46, 88, 46, 96, 56)
  poly('#853527', 74, 44, 78, 40, 82, 44, 78, 49)
  line('#ffb24a', 74, 44, 78, 40, 82, 44, 78, 49, 74, 44)
  b('#fffa95', 77, 43, 2, 3)
  plate()
  // An arched baffle turns the modest tarp into a plated valance.
  for (const [x, y] of [
    [92, 22],
    [122, 20],
    [155, 19],
  ]) {
    poly(
      '#132638',
      x - 2,
      y - 1,
      x + 1,
      y + 5,
      x + 7,
      y + 6,
      x + 13,
      y + 4,
      x + 16,
      y - 3,
      x + 11,
      y,
      x + 5,
      y + 1
    )
    line('#1b5565', x - 1, y - 1, x + 3, y + 3, x + 7, y + 4, x + 13, y + 2, x + 16, y - 3)
    line('#c07433', x - 2, y, x + 2, y + 5, x + 7, y + 6, x + 12, y + 5, x + 16, y)
    line('#ffde8f', x + 5, y + 5, x + 8, y + 6, x + 11, y + 5)
    b('#e1a049', x + 6, y + 1, 3, 3)
    b('#fff3c1', x + 7, y + 2)
  }
  plate(null)
}

export function drawCaravan(c, level) {
  const p = bench(c, 1)
  timber(p)
  oak(p, level)
  stack(p, level - 1)
  canopy(p, level - 1)
  canvasTrim(p, level)
  hearth(p, level - 1)
  hanger(p, 35, 42, level)
  counter(p, level)
  wheel(p, level - 1)
  chests(p)
  if (level === 3) guildMetal(p)
}

// Suspended lamp. The metalwork swings with the chain, light stays warm.
function lantern({ b, line, poly, plate }, small, phase, impact, level) {
  const x0 = small ? 176 : 35
  const x = x0 + round(1.7 * sin(phase * 2 + (small ? 1 : 0)) + impact)
  const y = (small ? 53 : 60) - round(impact)
  const w = small ? 3 : 5,
    h = small ? 3 : 4
  const p = level === 1 ? iron : brass
  line(p[1], x0, small ? 36 : 42, x, y - h - 3)
  line(p[2], x0 - 1, small ? 36 : 42, x - 1, y - h - 3)
  b(p[3], x - 1, y - h - 5, 2, 2)
  poly(
    p[1],
    x - w - 2,
    y - h - 1,
    x - 2,
    y - h - 4,
    x + 2,
    y - h - 4,
    x + w + 2,
    y - h - 1,
    x + w + 2,
    y - h,
    x - w - 2,
    y - h
  )
  b(p[2], x - w, y - h - 2, w * 2)
  b(p[3], x - 2, y - h - 3, 2, 2)
  b('#4c1c24', x - w, y - h, w * 2 + 1, 2 * h + 1)
  b('#fc8026', x - w + 1, y - h + 1, 2 * w - 1, h * 2 - 1)
  b('#ffdc47', x - w + 1, y - h + 2, 2 * w - 1, h * 2 - 3)
  b('#fffab1', x - w + 2, y - h + 2, w, 2 * h - 3)
  b('#ffa51d', x + 1, y - h + 1, 1, 2 * h - 1)
  b('#fff5a9', x + w - 1, y - h + 1, 1, 2 * h - 3)
  b(p[0], x - w - 1, y + h, 2 * w + 3, 2)
  b(p[2], x - w, y + h, 2 * w + 1)
  b(p[1], x - 1, y + h + 2, 3)
  plate()
}

function railTools({ b, line, plate }, phase, impact) {
  const sway = round(sin(phase * 3) + impact * 3)
  for (const d of [-1, 1]) {
    line('#63516c', 165 + 2 * d, 44, 165 + 2 * d, 49, 165 + sway - d, 54, 165 + sway - 3 * d, 60)
    line('#c39682', 164 + 2 * d, 44, 164 + 2 * d, 49, 164 + sway - d, 54, 164 + sway - 3 * d, 60)
  }
  b('#ed9946', 164 + round(sway / 2), 52, 2)
  plate()
}

function grindstone({ b, oval, line, plate }, level, phase) {
  const colors = level === 3 ? brass : iron
  oval('#483341', 155, 71, 9)
  oval('#c29e94', 154, 70, 9)
  oval('#584d68', 154, 71, 8)
  oval('#816a79', 154, 70, 7)
  for (let i = 0; i < 8; i++) {
    const angle = phase * 2 + (PI * i) / 4
    const x = 154 + round(6 * cos(angle)),
      y = 70 + round(6 * sin(angle))
    line(i % 2 ? '#c39b8b' : '#9a7a87', 154, 70, x, y)
    if (i === 2 || i === 6) b('#544356', x, y, 2)
  }
  oval(colors[0], 154, 70, 4)
  oval(colors[2], 154, 70, 3)
  b(colors[3], 152, 68, 3)
  plate()
  // Fixed bearing and crank in front of the spinning stone.
  const dx = round(5 * cos(phase * 2)),
    dy = round(5 * sin(phase * 2))
  for (const d of [-1, 1]) {
    line('#702d23', 154, 71, 154 + d * 6, 78)
    line('#cf7938', 155, 71, 155 + d * 6, 78)
  }
  b('#211b2f', 153, 69, 3, 3)
  line('#d0a37b', 154, 70, 154 + dx, 70 + dy)
  b('#ffbc66', 153 + dx, 69 + dy, 3, 2)
  plate()
}

function fabric({ b, plate }, level, phase) {
  // Wind lifts each row by a different amount. A point passes along the
  // woven band instead of translating the whole pennant as one rigid tile.
  const length = level === 3 ? 36 : level === 2 ? 24 : 19
  for (let j = 0; j < length; j++) {
    const x = 181 + round(((sin(phase * 3 - j / 4) + 0.6 * sin(phase * 2)) * j) / 16)
    const w = Math.min(level === 3 ? 6 : 4, length - 1 - j)
    b('#143445', x, 44 + j, w + 1)
    b('#41848b', x + 1, 44 + j, Math.max(1, w - 1))
    if (level === 3) {
      b('#6b1429', x, 44 + j, w + 1)
      if (w > 0) b('#ad2132', x + 1, 44 + j, w)
      if (j > 6 && j < 16) {
        const n = round(3 - 0.7 * Math.abs(11 - j))
        b('#f4ab54', x + 3 - n, 44 + j, 2 * n + 1)
        if (n > 1) b('#8f202b', x + 3, 44 + j)
      }
    }
    if (j === length - 7 || j === length - 6) b(j === length - 7 ? '#e28f48' : '#ffcc7e', x, 44 + j, w + 1)
  }
  plate()
  if (level !== 3) return
  for (let i = 0; i < 36; i++) {
    const x = 56 - i
    const wave = sin(phase * 3 - i / 5)
    const y = 7 + round(i / 14 + ((1.8 * wave + 0.65 * cos(phase * 2 - i / 8)) * i) / 30)
    const tip = Math.max(0, i - 28)
    const color = wave < -0.5 ? '#842035' : wave > 0.5 ? '#ef4824' : '#c02e28'
    b('#ffbb59', x, y)
    b(color, x, y + 1, 1, 5 - Math.ceil(tip / 2))
    b('#7c1a32', x, y + 6 + Math.floor(tip / 2), 1, 4 - Math.floor(tip / 2))
    b('#e26a3c', x, y + 9)
    if (i < 28) b(color, x, y + 6)
    if (i > 5 && i < 13 && Math.abs(i - 9) < 4) {
      const n = 3 - Math.abs(i - 9)
      b('#ffdd78', x, y + 4 - n, 1, 2 * n + 1)
      if (n >= 2) b('#d1452a', x, y + 4)
    }
  }
  plate()
}

export function drawRigging(c, level, t, impact = 0) {
  const p = bench(c, 1),
    phase = (2 * PI * (t % 4800)) / 4800
  fabric(p, level, phase)
  railTools(p, phase, impact)
  if (level > 1) {
    grindstone(p, level, phase)
    lantern(p, true, phase, impact, level)
  }
  lantern(p, false, phase, impact, level)
  p.b('#e1c295', 167 + round(2 * sin(phase * 4)), 80, 3)
  p.plate(null)
}
