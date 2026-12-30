// Bronze hardware, carved facets and lit inscriptions, on a 24 px grid.
const dark = '#100f20'
const brass = ['#663036', '#b0592e', '#ec9d3f', '#ffda71', '#fff5c1']
const steel = ['#24304d', '#465674', '#7a91ac', '#b5cddd', '#f1f9ff']
const colors = {
  essence: ['#212c64', '#3155ac', '#218ec8', '#65e8f5', '#d4fffb'],
  might: ['#511f40', '#9c2642', '#e55038', '#ff9853', '#ffefa1'],
  vigor: ['#113241', '#137164', '#30b784', '#8df8af', '#edffca'],
  haste: ['#372458', '#673a9d', '#a26ae3', '#dda3ff', '#fff6ff'],
  ember: ['#6a1734', '#bb252d', '#fa5022', '#ffb932', '#fff8bc'],
  razor: ['#711b39', '#bb3738', '#ff6d28', '#ffbc63', '#fffbd0'],
  reinforced: ['#1e2a6e', '#3e56a1', '#418ad6', '#77c7ff', '#e5feff'],
  vital: ['#661848', '#af2666', '#eb4e7c', '#ff99ad', '#ffebdb'],
}
export function drawLoot(c, { type }, variant) {
  const alt = variant === 'B',
    p = colors[type] ?? brass
  const box = (k, x, y, w = 1, h = 1) => {
    c.fillStyle = k
    c.fillRect(x, y, w, h)
  }
  const row = (k, y, a, b) => box(k, a, y, b - a + 1)
  const line = (k, x, y, u, v) => {
    const n = Math.max(1, Math.abs(u - x), Math.abs(v - y))
    for (let i = 0; i <= n; i++) box(k, Math.round(x + ((u - x) * i) / n), Math.round(y + ((v - y) * i) / n))
  }
  function stamp(x, y, rows, inks) {
    rows.split('/').forEach((line, i) =>
      [...line].forEach((n, j) => {
        if (n !== '.') box(inks[n], x + j, y + i)
      })
    )
  }
  const gem = (x, y, w, h, m) => {
    for (let i = -h; i <= h; i++) {
      const r = Math.floor(w * (1 - Math.abs(i) / h))
      row(dark, y + i, x - r, x + r)
      if (r < 1) continue
      const a = Math.ceil(r * 0.58)
      row(m[i <= 0 ? 3 : 1], y + i, x - r + 1, x + r - 1)
      row(m[i <= 0 ? 2 : 0], y + i, x + a - 1, x + r - 1)
      row(m[i < 0 ? 4 : 2], y + i, x - r + 1, x - a + 1)
      row(m[i < 0 ? 1 : 3], y + i, x - Math.floor(r / 4), x + Math.floor(r / 3))
    }
  }
  function coin(x, y, v) {
    const edge = [3, 5, 6, 7, 7, 8, 8, 8, 8, 8, 7, 7, 6, 5, 3]
    edge.forEach((r, i) => {
      const t = y + i
      row(dark, t, x - r, x + r)
      if (!i || i === 14) return
      row(v[i < 8 ? 3 : 1], t, x - r + 1, x + r - 1)
      if (i > 1 && i < 13) row(v[i < 5 ? 1 : 2], t, x - r + 3, x + r - 3)
    })
    box(v[4], x - 4, y + 2, 4)
    box(v[4], x - 6, y + 4, 2)
  }
  if (type === 'tokens') {
    if (!alt) {
      for (const [x, y] of [
        [10, 8],
        [12, 5],
        [11, 1],
      ])
        coin(x, y, brass)
      stamp(8, 5, '..00../.0330./003300/034430/.0330./..00..', [brass[0], ...brass.slice(1)])
    } else {
      coin(12, 7, steel)
      coin(12, 4, brass)
      for (const x of [3, 17]) stamp(x, 3, '1111/1331/0121/.011/..01', [dark, ...brass])
      gem(12, 11, 5, 7, colors.ember)
      box(brass[4], 4, 7, 3)
      box(brass[4], 5, 6, 1, 3)
    }
  } else if (type === 'essence') {
    if (alt) {
      gem(5, 14, 4, 7, colors.haste)
      gem(18, 10, 4, 8, p)
    }
    gem(alt ? 11 : 12, alt ? 13 : 12, alt ? 7 : 10, alt ? 10 : 11, p)
    if (alt) gem(11, 12, 3, 5, brass)
    box('#fff', 5, 7, 5)
    box('#fff', 7, 5, 1, 5)
  } else if (type === 'ember') {
    if (alt) {
      for (let i = 0; i < 3; i++) gem(6 + 6 * i, i === 1 ? 10 : 14, 5, i === 1 ? 9 : 6, p)
      stamp(
        2,
        13,
        '1.....1......1....1/121...121..121..121/.13211123443211131./.12333332222333321./..110122211222011../....11133333311..../.....011111110.....',
        [dark, ...brass]
      )
    } else {
      stamp(
        3,
        1,
        '..........1....../.........12....../........1231...../.......12231..1../...1..122341.11../...211223441.21../...212233441121../..12223334432221./..12233344432221./.1123333444433221/01223344554433221/01223445555443321/01223455555443321/.122345554443321./.01223444333221../..001122222110...',
        [dark, ...p]
      )
      for (let i = 0; i < 8; i++) {
        let d = [4, 7, 9, 8, 7, 6, 4, 2][i]
        row(dark, 15 + i, 12 - d, 12 + d)
        row(i < 3 ? p[0] : '#362235', 15 + i, 13 - d, 11 + d)
      }
      stamp(5, 15, '..132...2421../.32123221.143./21.1.121...12./....1.21.121../......1..21...', [dark, ...p])
    }
  } else if (type === 'scrap') {
    const ingot = (x, y, m) => {
      stamp(
        x,
        y,
        '....0000000000/...04444444420/..043333333120/.0433333331220/04444444412210/0333333331210./022222222110../00000000000...',
        [dark, ...m]
      )
    }
    if (!alt) {
      ingot(2, 14, steel)
      ingot(8, 11, steel)
      ingot(4, 6, steel)
      line('#ffffff', 6, 10, 9, 7)
      box(brass[2], 12, 9, 3)
    } else {
      for (let y = -9; y <= 9; y++)
        for (let x = -9; x <= 9; x++) {
          const r = x * x + y * y,
            edge = Math.cos(Math.atan2(y, x) * 8) > 0 ? 87 : 55
          if (r > edge || r < 11) continue
          const z = r > edge - 15 || r < 18 ? dark : steel[y + x < 0 ? 3 : 1]
          box(z, 11 + x, 11 + y)
        }
      ingot(8, 14, brass)
    }
  } else if (type === 'stash') {
    const m = alt ? colors.haste : brass
    for (let y = 0; y < 16; y++) {
      const r = [7, 9, 10, 11][y] ?? (y > 13 ? 10 : 11)
      row(dark, y + 4, 12 - r, 11 + r)
      if (y === 0 || y === 15 || y === 7) continue
      row(m[y === 1 || y === 6 ? 3 : y < 6 ? 1 : 0], y + 4, 13 - r, 10 + r)
      if (y === 3 || y === 11 || y === 13) row(m[2], y + 4, 13 - r, 10 + r)
    }
    for (const x of [4, 17]) {
      box(dark, x - 1, 6, 5, 13)
      box(brass[1], x, 6, 3, 12)
      box(brass[3], x, 6, 1, 11)
      for (const y of [7, 10, 15, 17]) box(brass[4], x + 1, y)
    }
    box(brass[2], 2, 12, 20)
    box(brass[4], 2, 11, 19)
    if (alt) gem(12, 12, 5, 6, colors.vigor)
    else stamp(9, 9, '000000/043320/032120/030020/021120/012210/000000', [dark, ...brass])
  } else {
    const rune = ['might', 'vigor', 'haste'].includes(type)
    const rim = alt ? brass : steel
    for (let i = -10; i <= 10; i++) {
      const r = rune
        ? alt
          ? 10 - Math.floor(Math.abs(i) * 0.73)
          : 9 - Math.max(0, Math.abs(i) - 6)
        : alt
          ? Math.ceil(Math.sqrt(100 - i * i))
          : 9 - Math.max(0, Math.abs(i) - 4)
      row(dark, 12 + i, 12 - r, 12 + r)
      if (Math.abs(i) === 10) continue
      row(rim[i < 0 ? 3 : 1], 12 + i, 13 - r, 11 + r)
      if (Math.abs(i) > 8) continue
      row(rim[i < 0 ? 2 : 0], 12 + i, 14 - r, 11 + r)
      row(p[0], 12 + i, 15 - r, 10 + r)
      if (r >= 5) row('#1c1b34', 12 + i, 16 - r, 9 + r)
    }
    const glyphs = {
      might: '...1.../..131../.13331./1313131/..131../..131../..131../.11311./..111..',
      vigor: '...1.../.1.31../131311./.133131/..1331./..131../.13131./..131../...1...',
      haste: '....11./...131./..131../.13331./..131../.13331./..131../.131.../.11....',
      razor: '.....11/....131/...131./..131../.131.1./.13131./..131../.13131./.11..1.',
      reinforced: '...1.../..131../1133311/1311131/131.131/131.131/.13131./..131../...1...',
      vital: '.11.11./1341431/1343431/1333331/.13331./..131../...1.../.11311./...1...',
    }
    const mark = glyphs[type]
    mark.split('/').forEach((r, y) =>
      [...r].forEach((v, x) => {
        if (v !== '.') box(p[+v], x + 9, y + 8)
      })
    )
    if (alt) {
      for (const i of [3, 21]) box(p[4], 11, i, 3)
      box(p[4], 4, 12)
      box(p[4], 20, 12)
    } else {
      box(rim[4], 6, 5, 4)
      box(rim[4], 5, 6, 1, 3)
    }
  }
}
