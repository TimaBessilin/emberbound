import { LAST_WAVE } from '../core/balance.js'

// A chain of floating islands, drawn on the same small grid as the item icons.
const biomes = [
  ['#96c74c', '#506c35', '#bd773d'],
  ['#43b18a', '#235763', '#7ab5a5'],
  ['#659bd6', '#3e507e', '#8794c3'],
  ['#eb9156', '#883f4a', '#d77956'],
  ['#df8eff', '#744576', '#b582fa'],
]
function island(i, current) {
  const [sun, shade, stone] = biomes[i],
    ink = '#080e20'
  let shapes = ''
  const box = (x, y, w, h, c) =>
    (shapes += '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + c + '"/>')
  function pine(x, y, h) {
    box(x - 1, y - h, 2, h, ink)
    for (let j = 1; j <= 4; j++) {
      const top = y - h + j * 2 - 2
      box(x - j, top, j * 2, 4, ink)
      box(x - j + 1, top, j * 2 - 2, 3, shade)
      box(x - j + 1, top, j, 1, sun)
    }
  }
  for (let k = 0; k < 8; k++) {
    let b = 1 + Math.floor(3 + k * 1.8)
    box(b, 20 + k, 40 - b * 2, 2, ink)
    box(b + 1, 20 + k, 38 - b * 2, 1, k < 3 ? shade : '#334059')
  }
  for (let x = 6; x < 33; x += 4) box(x, 22, 2, 1 + Math.floor(Math.abs(Math.sin(x)) * 3), '#202338')
  box(3, 19, 34, 2, sun)
  box(6, 17, 28, 2, shade)
  box(2, 20, 36, 1, sun)
  if (i === 0) {
    pine(8, 19, 13)
    pine(31, 19, 11)
    box(13, 10, 14, 10, ink)
    box(14, 12, 12, 7, stone)
    box(16, 14, 3, 3, '#ffc85b')
    box(21, 14, 3, 5, ink)
    for (let a = 0; a < 7; a++) {
      box(18 - a, 5 + a, 4 + a * 2, 2, ink)
      box(19 - a, 5 + a, 2 + a * 2, 1, a < 5 ? '#f76637' : '#a74431')
    }
    box(23, 5, 2, 4, ink)
  } else if (i === 1) {
    for (const [x, h] of [
      [11, 14],
      [27, 15],
      [16, 17],
      [22, 14],
      [31, 10],
      [7, 11],
    ])
      pine(x, 20, h)
    box(21, 17, 2, 3, '#ffe398')
  } else if (i === 2) {
    for (let a = 0; a < 14; a++) {
      const d = 3 + Math.round(0.85 * a)
      box(20 - d, a + 6, d * 2, 1, shade)
      box(20 - d, a + 6, 3, 1, stone)
      if (a > 4) box(19 - Math.floor((a - 4) / 2), a + 6, 2 + Math.floor((a - 4) / 2) * 2, 1, ink)
    }
    for (const x of [9, 13, 27, 30]) {
      box(x, 15 + (x % 3), 2, 4, '#3d79ca')
      box(x, 14 + (x % 3), 1, 4, '#93faff')
    }
  } else if (i === 3) {
    for (const [x, h] of [
      [8, 9],
      [14, 15],
      [23, 13],
      [29, 7],
    ]) {
      box(x - 1, 19 - h, 6, h + 1, ink)
      box(x, 19 - h, 4, h, stone)
      box(x, 19 - h, 1, h, '#ffe59e')
      box(x + 1, 22 - h, 2, 2, ink)
      box(x - 1, 18 - h, 2, 2, stone)
      box(x + 3, 18 - h, 2, 2, stone)
    }
    box(18, 10, 6, 3, shade)
    box(18, 10, 6, 1, '#ffe59e')
  } else {
    for (let y = -7; y <= 7; y++) {
      const w = Math.round(Math.sqrt(54 - y * y))
      box(20 - w, 10 + y, 2 * w, 1, sun)
      if (w > 3) box(22 - w, 10 + y, 2 * w - 4, 1, ink)
    }
    for (const x of [8, 11, 15, 24, 28, 31]) box(x, 11 + (x % 6), 2, 10 - (x % 6), shade)
    box(19, 8, 2, 5, '#ffcb61')
  }
  if (current) {
    box(3, 4, 1, 15, '#fff3ce')
    box(4, 4, 7, 4, '#fa6837')
    box(10, 5, 2, 2, '#ffbf4a')
  }
  return (
    '<svg width="105" height="76" viewBox="0 0 40 29" shape-rendering="crispEdges" aria-hidden="true">' +
    shapes +
    '</svg>'
  )
}
const positions = [
  [12, 61],
  [31, 25],
  [50, 61],
  [69, 25],
  [88, 61],
]
const compact = [
  [23, 14],
  [76, 14],
  [50, 46],
  [23, 78],
  [76, 78],
]
function track(arr, style, known) {
  const path = arr.map(([x, y], idx) => {
    if (!idx) return 'M' + x + ' ' + y
    const [a, b] = arr[idx - 1]
    return 'C' + (a + (x - a) * 0.5) + ' ' + b + ' ' + (a + (x - a) * 0.5) + ' ' + y + ' ' + x + ' ' + y
  })
  return (
    '<svg aria-hidden="true" class="trail ' +
    style +
    '" viewBox="0 0 100 100" preserveAspectRatio="none">' +
    [path.join(' '), path.slice(0, known + 1).join(' ')]
      .map(
        (d, j) =>
          '<path d="' +
          d +
          '" stroke="' +
          (j ? '#ffd17f' : '#718097') +
          '" stroke-width="3" vector-effect="non-scaling-stroke" stroke-dasharray="5 5" fill="none"/>'
      )
      .join('') +
    '</svg>'
  )
}
export function roadView({ areas, gates, current, selected, game, run, blocked }) {
  const known = gates.findLastIndex((n) => n <= game.maxWave)
  const buttons = areas
    .map((name, i) => {
      const [x, y] = positions[i],
        [a, b] = compact[i]
      return `<button class="isle ${i > known ? 'distant' : ''} ${current === i ? 'here' : ''}" data-do="region:${i}" aria-pressed="${i === selected}" style="--x:${x}%;--y:${y}%;--a:${a}%;--b:${b}%">${island(i, i === current)}<span>${name}</span>${i === current ? '<small>Wave ' + game.wave + '</small>' : ''}</button>`
    })
    .join('')
  const gate = gates[selected]
  const to =
    game.wave < game.maxWave && ((selected === known && current !== selected) || game.wave === gate)
      ? game.maxWave
      : gate
  const text =
    selected > known
      ? 'Reach wave ' + gate
      : to === game.wave
        ? 'You are here'
        : to === game.maxWave
          ? 'Return to wave ' + to
          : 'Travel to wave ' + to
  const crowns = run.trophies.filter((n) => n >= gate && n < (gates[selected + 1] || Infinity))
  const trophies =
    crowns.length > 8
      ? '<details data-zone="' +
        selected +
        '"><summary>' +
        crowns.length +
        ' trophies, latest at wave ' +
        Math.max(...crowns) +
        '</summary>' +
        crowns.join(', ') +
        '</details>'
      : crowns.length
        ? 'Trophies from waves ' + crowns.join(', ')
        : selected === 4 && run.finished
          ? 'The Abyss is yours'
          : 'First crown at wave ' + Math.ceil(gate / 5) * 5
  const title = areas[selected]
  return `<div class="road">${track(positions, 'long', known)}${track(compact, 'short', known)}${buttons}</div>
 <div class="region-action"><div><h3>${title}</h3><p>Waves ${gate}–${selected === 4 ? LAST_WAVE : gates[selected + 1] - 1}</p></div><button data-do="travel:${to}" class="sub" ${selected > known || blocked || to === game.wave ? 'disabled' : ''}>${text}</button></div>
 <div class="trophy-line">${trophies}</div>
 ${game.wave < game.maxWave && to !== game.maxWave ? '<button class="sub wide" data-do="travel:' + game.maxWave + '" ' + (blocked ? 'disabled' : '') + '>Return to wave ' + game.maxWave + '</button>' : ''}`
}
