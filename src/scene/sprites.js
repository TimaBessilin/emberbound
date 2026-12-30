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
