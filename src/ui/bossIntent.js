import { rekindle } from '../core/reforgeJourney.js'
import { glyph, pixelRuns } from './glyphs.js'

// Small silhouettes of the weapons and powers carried by the six bosses.
// The 16px marks sit in the middle of a standard 24px HUD glyph.
const ink = {
  k: '#0d0c1b', d: '#30314e', s: '#586185', m: '#91a3c7', l: '#d7e7ef', w: '#fff8ce',
  o: '#a44725', g: '#ed8c2c', y: '#ffd85c', r: '#b32d37', f: '#ff5531',
  b: '#325671', c: '#43c8df', a: '#9dfdf2', p: '#8147a6', v: '#e299ff',
}

const marks = {
  king: [
    '.........kkkk...',
    '........kggoyk..',
    '.......kwyygok..',
    '......klmddykk..',
    '.....klmddksmk..',
    '....klmddkssmlk.',
    '...kgmddkssmmlk.',
    '...kygdkssmllwk.',
    '...kkoyksmllwk..',
    '...kgkgykllwk...',
    '..kgokkykgwk....',
    '.kgok..kkgk.....',
    'kyok....kk......',
    'kogk............',
    '.kk.............',
  ],
  knight: [
    '.......kk.......',
    '.....kkyykk.....',
    '...kkyyllggkk...',
    '.kkyylmssmdggkk.',
    'kyymssgyygssdgok',
    'kylsdkgffokdddgk',
    'kgmdkoywfgokkdok',
    'kgmdkoyffgokkdok',
    '.kgmdkgygokddok.',
    '.kgmsdkggkdddok.',
    '..kgmskggkddok..',
    '...kgmkggkdok...',
    '....kgmyydok....',
    '.....kgygok.....',
    '......kgok......',
    '.......kk.......',
  ],
  troll: [
    '....kkkkkkkk....',
    '...klmmmssssk...',
    '..klssskmmdssk..',
    '.klssskaakddddk.',
    '.kmmdkccbkddsdk.',
    '..kkkckacckkkk..',
    '.kmmkkbckkmmssk.',
    'klssdkakklsdssdk',
    'klsddkcbkssddddk',
    '.kddkkkackkdddk.',
    '..kkmmkcbkmkkk..',
    '.klmmmkkkmmdddk.',
    'klssddkakssddddk',
    '.kkkkkcackkkkkk.',
    '.....kbckk......',
    '......kk........',
  ],
  wyvern: [
    '...........kkkkk',
    '.......kkkklaakk',
    '.....kklaacckk..',
    '...kklaaccbk....',
    '..klaacckkkk....',
    '.kacckccbaakk...',
    '.kckckbbkck.....',
    'kckkcbkcbcakk...',
    'kk.kcbkbckck....',
    'k..kck.kack.....',
    '...kk..kck......',
    '...k...kk.......',
    '.......k....ka..',
    '......c...kak...',
    '....cc...ck.....',
    '..cc............',
  ],
  lord: [
    '.......v.....v..',
    '...p..pvp...pk..',
    '..vp.kvvvkkpp...',
    '..ppkllllmkppk..',
    '.ppklwlllmmkpp..',
    '.vklwlllmmsdkv..',
    'pkllmmllmsdddkp.',
    'pklkkkmmkkkddkp.',
    'pklkvpkdkppdskp.',
    '.kmkkkddkkksdk..',
    '..kllmkkmssdk...',
    '...kkllllskk....',
    '....klkmksk.....',
    '.....kdkdk......',
    '......kkk.......',
  ],
  dragon: [
    '............rrk.',
    '...........rfk..',
    '........r.rfgr..',
    '.......rrrfgr...',
    '......rfrrgf..r.',
    '.....rfggfrrrfk.',
    '...rrfgygfffgk..',
    '..rfgggygyggr...',
    '.rggyywwygfr....',
    '.fgywwyygfr..rk.',
    'rfywwwggfr..rf..',
    'rgywwygygggfr...',
    '.fywyygffrrk....',
    '.rggggfr........',
    '..rrfrk.........',
    '....kk..........',
  ],
}

function mark(id) {
  if (!Object.hasOwn(marks, id)) return ''
  return glyph('boss-' + id, 48, () => {
    const pixels = []
    marks[id].forEach((row, y) => {
      for (let x = 0; x < row.length; x++) pixels[(y + 4) * 24 + x + 4] = ink[row[x]]
    })
    return pixelRuns(pixels)
  })
}

function preview(enemy) {
  if (!enemy.isBoss || enemy.hp <= 0) return
  const move = enemy.mechanics?.preview
  if (!move) return
  // The hero may still block or dodge. This is attack power, not HP loss.
  return { ...move, power: Math.max(1, Math.round(enemy.attack * move.multiplier)) }
}

// Keep the button itself mounted as attacks land, even mid-tap.
export function bossIntent(enemy) {
  const move = preview(enemy)
  if (!move) return null
  return {
    danger: move.danger,
    progress: Math.round(move.progress * 100) + '%',
    content: `${mark(move.id)}
    <span${move.blood?.name === move.label ? ' class="road-risk"' : ''}><span class="sr-only">${move.danger ? 'Heavy attack' : 'Next attack'}, </span>${move.label}<small>${move.phase}</small></span>
    <span class="intent-power">${move.power} ATK</span>
    <span aria-hidden="true">›</span>`,
  }
}

export function bossDetails(enemy) {
  const move = preview(enemy)
  if (!move) return ''
  return `<section class="boss-details">
    <div>${mark(move.id)}<strong${move.blood?.name === move.label ? ' class="road-risk"' : ''}>${move.label}</strong><span>${move.phase}</span></div>
    <p>Next hit deals ${move.power} damage before defense.</p>
    <p>${move.hint}</p>
    ${enemy.hunted ? '<p><strong>' + (enemy.mechanics.missed ? 'Hunt missed' : 'Blood hunt') + '</strong> ' + rekindle.hunt.challenge + '</p>' : ''}
    ${move.blood ? '<p class="blood-move"><strong>' + move.blood.name + '</strong> ' + move.blood.hint + '</p>' : ''}
  </section>`
}
