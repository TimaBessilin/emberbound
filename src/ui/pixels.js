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
  scrap:
    '.........kkk/......kkkwwk/....kkwwiisk/...kwiiissbk/..kiiissbbk./..ksbbkkwwkk/.kkkkkwwiisk/kiwwiiiissbk/kiiisssbbkk./kssbbbkkk.../.kkkkk......',
  essence:
    '.....kk...../....kwwk..../...kwffvk.../..kwffvcck../.kwffvvccuk./kffffvcccuuk/kffvvvccuuuk/.kvvvccuuuk./..kcccuuuk../...kcuuuk.../....kuuk..../.....kk.....',
  tokens:
    '...kkkkkk.../..kyyyyyok../.kyhhhyyyok./kyhyooyyyook/kyhoyyyoyook/kyhoyooyyook/kyyoyyoyyork/kyyyoooyyork/.koyyyyyork./..koooorrk../...kkkkkk...',
  forge:
    '....kkk...../...kwwik..../..kwiiisk.../.kwiissssk../.kiissbissk./..kssbbkisk./..kakkk.kkk./.kak......../ktk........./kk..........',
  gear: '...kkkkkk.../..kwwiiisk../.kwiwiiissk./kwiwwiissssk/kwiiiissssbk/ksssssssbbbk/.kkwiikkkkk./.kiwikikisk./.ksiikikisbk/..ksikiksbk./...kbkikbk../....kkkkk...',
  hero: '....kkkk..../..kkatttkk../.katnnnnntk./.ktahhhaatk./.knhkhhkhak./.knhaaaaank./..kntaaank../...kttttk.../.kkkrddrkkk./kiiskrrksiik/kssbkrrkbsbk/kbbkddddkbkk',
  quests:
    '..kkkkkkkkk./.khhhhhhyyak/khyyaaaaayak/khyyhhyyaakk/khyaaaayak../khyyyyyyak../khyaaayyak../khyyyyyyak../khyaaaaayk../khyyyyyyak../.kaaaaaaak../..kkkkkkkk..',
  stash:
    '..kkkkkkkk../.kayyyaaaak./kaatttttttnk/kyatttttttak/kykkkkkkkkak/ksssskkysssk/kaatkyyktank/ktntkyyktnnk/ktnttkkttnnk/ksssbssbsssk/.kkkkkkkkkk.',
  map: '.........kk./.kk..kk.khk./.khkkhhkhak./.khyyhhahak./.khlghhyyrk./.khygllrrak./.khyyrrahak./.khyrlylyk../.khrllhlkk../.kykkhyk..../.kk..kk.....',
  crown:
    '.....kk...../....khyk..../kk..kyok..kk/khykyyoykkyk/kyyyyyyyyyok/.kyooyyyoork/.koyyyryyork/.kyhyooryyok/.kyoooooook./.kkkkkkkkkk.',
  helmet:
    '...kkkkkk.../..kwwwwisk../.kwiiwiissk./kwiiiiisssbk/kwiikkkkkkkk/kiikbbibibsk/kiikbkikiksb/ksikbkikiksb/.kskbkikiksb/..kkkkskbkk./......kkk...',
  bodyArmor:
    '..kkk..kkk../.kwiskksiwk./kwwiiwwiissk/kisssiiissbk/kbkiissiikbk/..kwissisk../..kiissisk../..kissssbk../..kttkytbk../..ksbbbbbk../..kkkkkkkk..',
  boots:
    '...kkkkkk.../...kyyyttk../...kattnnk../...kttntnk../...ktttnnk../..katttnnk../.katttnnnk../kayttnnnnk../ktttnnnnnk../kkkkkkkkkk..',
  coat: '....kkkk..../...kryyrk.../...korrdk.../..korrrddk../..korrdrdk../..korrdrdk../.korrrdrddk./.korrrdrddk./korrrdrdddk./krddrdkkddk./kk..kk..kkk.',
  bag: '...kkkkkk.../..kattnntk../.kattntnntk./.kkkkkkkkkk./.kyyyyyyyyk./..kattntnk../.kattttntnk./kaattttnnnnk/katttnnnnnnk/kttnnnnnnnnk/.kkkkkkkkkk.',
  ring: '....kkkk..../...kwffvk.../..kkffvckk../.kykcvukkok./khyokkkkyyok/kyok....kyok/kyok....kyok/kyok....kyok/.kyok..kyok./..kyykkyok../...koooork../....kkkk....',
  rightHand:
    '.....kk...../...kkiikk.../.kkiwwiiikk./kiwwvffvvvik/kiwvffvvccsk/kiwvvvvccusk/kiivvcccubsk/.kivcccubsk./.kiiccubbsk./..kisiubsk../...kisbsk.../....kssk..../.....kk.....',
  leftHand:
    '...........kkkk/..........kwwik/.........kwwisk/........kwwisk./.......kwwisk../......kwwisk.../..kk.kwwisk..../..kykw iisk...../..koyyisk....../...koyyk......./..kakoyyk....../.ktk.kkok....../kyk....kk....../kk.............'.replace(
      ' ',
      ''
    ),
  emberblade:
    '...................rrr/.................rroyy/................royhyo/...............royhhyo/..............royhhyo./.............royhhyo../............royhhyo.../...........royhhyo..../..........royhhyo...../....kk...royhhyo....../....kyk.royhhyo......./....kyykoyhhyo......../.....koykyhyo........./......kyyyyo........../.....ktkyryyk........./....kankkyoyyk......../...kank..kkyyyk......./..kank.....kkkk......./.kyyk................./.kok................../..k...................',
  anvil:
    '................../.......oooooo...../......oyhhhyo...../.kkkkkkkkkkkkkkkk./kwiiiiiiiiiiwwwisk/.kisisssssssssiisk/..ksssssssssbbbkk./...kkbbbbbbbk...../.....kkbssbk....../.....ksisssbk...../....kwiiissbbk..../...kkkkkkkkkkkk.../..kyattnttntttnk../..katttntttnttnk../..kttntnttnntnnk../..kkkkkkkkkkkkkk..',
  hammer:
    '.....kkkkkkk..../....kffwwiisk.../...kffffwiissk../..kvfffwiiissk./.kcvvcviisssbk./..kuuccssbbbkk./...kkukakkkk.../.....kak......../....kak........./...kak........../..kak.........../.kvk............/.kk.............',
  daggers:
    '.............k./............kwk/...........kwik/....k.....kwisk/...kwk...kwisk./..kwik..kwisk../.kwisk.kwisk.../.kisk.kwissk.../kyskkkyykkk..../.kyk.ktyyk...../ktk.kakkok...../kk.ktk..kk...../..kyk........../..kk...........',
  thornmail:
    '...kk....kk.../k.kwwkkkkwwk.k/kiksvvffvvskik/ksiwvffffvwisk/.kivvffvvvvik./..kvvcccvcck../..kivccvccsk../.kkiivvvvsskk./.kvsiccucssvk./..ktttyytttk../..kssbkkbssk../..kkkk..kkkk..',
  goblin:
    '....kkkk..../...klllgkk../k.khlllllgkk/krklgllggkrk/.klkkglkkgk./..klhlghggk./..klgggggk../..kgkkwhmk../...kgggmk.../....kkkk....',
  heart: '.kkk..kkk./khoorkrrrk/korrrrrrdk/krrrrrrrdk/.krrrrrdk./..krrrdk../...krdk.../....kk....',
  skull:
    '..kkkkkk../.kiwwwwik./kiwwwwwisk/kwikwwkisk/kikkwikkik/kiikiikisk/.ksikkisk./..kiiiik../..kikikk../..kkkkkk..',
}
const alias = {
  blade: 'leftHand',
  rogue: 'daggers',
  warrior: 'rightHand',
  deathknight: 'skull',
  chest: 'stash',
}
const cache = new Map()
export function icon(key, size = 24) {
  key = alias[key] || key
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
