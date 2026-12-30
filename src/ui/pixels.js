import { appearance, itemIcon } from './armory.js'

// Hand-drawn sprites, shared between the bench, HUD and inventory.
const palette = {
  k: '#090e19',
  b: '#26324a',
  s: '#546483',
  i: '#9aabc6',
  w: '#e5f1fa',
  h: '#fff6c2',
  y: '#ffce60',
  o: '#ee8733',
  r: '#ba4931',
  d: '#673338',
  t: '#996139',
  a: '#cf9051',
  n: '#543431',
  v: '#46899a',
  f: '#82e2eb',
  c: '#347497',
  u: '#435da3',
  p: '#b190f3',
  l: '#9eca58',
  g: '#578342',
  m: '#334936',
}
const art = {
  bossMark: [
    '.......kk.......',
    '..kk..kyyk..kk..',
    '..kykkyhhykkyk..',
    '..koyyyrryyyok..',
    '...khhhhhhhhk...',
    '..kroooooooork..',
    '..kkiwwwwwwikk..',
    '.kiwhhhhhhhhwik.',
    '.kwwkkwwwwkkwwk.',
    '.kwkrrkkkkrrkwk.',
    '.kikookwwkookik.',
    '..kikkwkkwkkik..',
    '...kiwwwwwwik...',
    '....kwkiikiwk...',
    '....kikkkkkik...',
    '.....kkkkkk.....',
  ].join('/'),
  forge:
    '....kkk...../...kwwik..../..kwiiisk.../.kwiissssk../.kiissbissk./..kssbbkisk./..kakkk.kkk./.kak......../ktk........./kk..........',
  hero: '....kkkk..../..kkatttkk../.katnnnnntk./.ktahhhaatk./.knhkhhkhak./.knhaaaaank./..kntaaank../...kttttk.../.kkkrddrkkk./kiiskrrksiik/kssbkrrkbsbk/kbbkddddkbkk',
  quests:
    '..kkkkkkkkk./.khhhhhhyyak/khyyaaaaayak/khyyhhyyaakk/khyaaaayak../khyyyyyyak../khyaaayyak../khyyyyyyak../khyaaaaayk../khyyyyyyak../.kaaaaaaak../..kkkkkkkk..',
  map: '.........kk./.kk..kk.khk./.khkkhhkhak./.khyyhhahak./.khlghhyyrk./.khygllrrak./.khyyrrahak./.khyrlylyk../.khrllhlkk../.kykkhyk..../.kk..kk.....',
  anvil:
    '................../.......oooooo...../......oyhhhyo...../.kkkkkkkkkkkkkkkk./kwiiiiiiiiiiwwwisk/.kisisssssssssiisk/..ksssssssssbbbkk./...kkbbbbbbbk...../.....kkbssbk....../.....ksisssbk...../....kwiiissbbk..../...kkkkkkkkkkkk.../..kyattnttntttnk../..katttntttnttnk../..kttntnttnntnnk../..kkkkkkkkkkkkkk..',
  goblin:
    '....kkkk..../...klllgkk../k.khlllllgkk/krklgllggkrk/.klkkglkkgk./..klhlghggk./..klgggggk../..kgkkwhmk../...kgggmk.../....kkkk....',
  heart: '.kkk..kkk./khoorkrrrk/korrrrrrdk/krrrrrrrdk/.krrrrrdk./..krrrdk../...krdk.../....kk....',
  skull:
    '..kkkkkk../.kiwwwwik./kiwwwwwisk/kwikwwkisk/kikkwikkik/kiikiikisk/.ksikkisk./..kiiiik../..kikikk../..kkkkkk..',
}
const alias = {
  gear: 'helmet',
  blade: 'leftHand',
  rogue: 'daggers',
  warrior: 'rightHand',
  deathknight: 'skull',
}
const cache = new Map()
export function icon(key, size = 24) {
  if (typeof key === 'string' && Object.hasOwn(alias, key)) key = alias[key]
  const glyph = appearance(key)
  if (glyph) return itemIcon(glyph, size)
  if (typeof key !== 'string' || (!Object.hasOwn(art, key) && key !== 'flame')) key = 'anvil'
  if (key === 'flame') return `<img src="assets/flame.svg" width="${size}" height="${size}" alt="">`
  if (!cache.has(key)) {
    const rows = (art[key] || art.anvil).split('/'),
      paths = {}
    rows.forEach((r, y) =>
      [...r].forEach((c, x) => {
        if (palette[c]) paths[c] = (paths[c] || '') + `M${x} ${y}h1v1h-1z`
      })
    )
    cache.set(
      key,
      `viewBox="0 0 ${Math.max(...rows.map((r) => r.length))} ${rows.length}" shape-rendering="crispEdges">` +
        Object.entries(paths)
          .map(([c, path]) => `<path fill="${palette[c]}" d="${path}"/>`)
          .join('') +
        '</svg>'
    )
  }
  return `<svg aria-hidden="true" width="${size}" height="${size}" ${cache.get(key)}`
}
export function brand() {
  return '<img src="assets/wordmark.svg" width="648" height="126" alt="Emberbound">'
}
