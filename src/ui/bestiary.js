import { HUNTS, rekindle } from '../core/reforgeJourney.js'
import { bestiary, ENEMY_NAMES } from '../core/bestiary.js'
import { BOSS_NAMES, BLOOD_MOVES, createBossMechanics } from '../combat/bossMechanics.js'
import { AFFIXES, roadAttack } from '../combat/enemy.js'
import { enemyStats, bossStats, REGION_GATES } from '../core/balance.js'
import { enemyBust, paintFoe } from '../scene/foes/roster.js'
import { durations } from '../scene/knights/pixels.js'
import { icon } from './pixels.js'

export const bookMark = `<svg aria-hidden="true" viewBox="0 0 24 24" width="32" height="32" shape-rendering="crispEdges">
  <path fill="#090e19" d="M4 2h16v1h2v18h-2v1H4v-1H2V4h2z"/>
  <path fill="#723337" d="M4 3h16v1h1v14H4v1H3V4h1z"/>
  <path fill="#b54832" d="M7 4h13v12H7z"/>
  <path fill="#4a1e2d" d="M5 4h2v13H5zm4 3h8v7H9zM4 18h17v3H4z"/>
  <path fill="#ffd184" d="M4 3h4v1H4zm12 0h4v4h-1V5h-3zM4 15h3v1H4zm13 1h2v-2h1v3h-3zM4 18h15v2H4z"/>
  <path fill="#ab753e" d="M5 19h13v1H5z"/>
  <path fill="#eb6036" d="M8 18h3v5h-1v-1H9v1H8z"/>
  <path fill="#ffda82" d="M8 6h2v2h2v2H9V9H8zm9 0h2v3h-1v1h-3V8h2zm-6 4h5v4h-1v1h-3v-1h-1z"/>
  <path fill="#fff9df" d="M10 9h7v2h-7zm2 4h3v1h-3z"/>
  <path fill="#281733" d="M10 10h3v2h-2v-1h-1zm4 0h3v1h-1v1h-2zm-1 3h1v1h-1z"/>
</svg>`

const roster = [...ENEMY_NAMES, ...BOSS_NAMES]
const notes = {
  Goblin: 'The king posts a second guard on wave 4. Look for the same crooked blade when you return to farm.',
  Skeleton: 'Whatever held these bones together survived the fire. The blade still remembers its drill.',
  Zombie: 'Forge smoke draws them back to the road. They march long after the rest of the camp has gone quiet.',
  Bat: 'Watch the wings against the moon. The smallest shadow over the wagon often belongs to the biggest pair of ears.',
  Dragon: 'The youngest drakes follow the wagon for scraps of hot iron. The smith never feeds them twice.',
  Demon: 'Horns like anvil tips, eyes like hot coals. Even the smith lets this one pass the fire at a distance.',
  Scorpion: 'The smith once mistook a cast-off shell for a shield. The tail was still attached.',
  Spider: 'Silk from the road catches on the axle. The smith keeps a blade by the wheel for a reason.',
}

// Read the real sequence on a private copy. Include moves that only become
// possible when the hero interrupts an attack. Never advance a live fight.
const fieldStudies = new Map()
export function study(wave, route = null) {
  const key = wave + '/' + route
  if (fieldStudies.has(key)) return fieldStudies.get(key)
  const moves = new Map()
  const attack = roadAttack(bossStats(wave).atk, route)
  const blood = route === 'blood'
  const pattern = createBossMechanics(wave, false, blood)
  const record = ({ label, clip, multiplier }) => {
    const power = Math.max(1, Math.round(attack * multiplier))
    const move = moves.get(label) || { label, clip, min: power, max: power }
    move.min = Math.min(move.min, power)
    move.max = Math.max(move.max, power)
    moves.set(label, move)
  }
  // Sample the opening pattern, including every partial plate / seal
  // break, and the full reinforcement cycle when left unchecked.
  const id = pattern.preview.id
  const countered = createBossMechanics(wave, false, blood)
  const swings = blood && id === 'king' ? 6 : 3
  for (let step = 0; step < swings; step++) {
    record(pattern.preview)
    pattern.strike(attack)
    countered.receive(50, 'crit', 1000, 1000, 'hammer')
    record(countered.preview)
    for (let i = 0; i < 15; i++) {
      countered.receive(1, 'burn', 950 - i, 1000)
      record(countered.preview)
    }
    countered.strike(attack)
  }
  if (blood && id === 'troll') {
    // Once its healing reserve runs out, the same armored hit is Quake.
    const spent = createBossMechanics(wave, false, true)
    spent.exhaustRecovery()
    do {
      record(spent.preview)
      spent.receive(1, 'normal')
    } while (spent.preview.progress > 0)
  }
  if (blood && id === 'knight') {
    // A flurry can trigger Riposte with the guard intact, broken or down.
    for (const first of ['normal', 'crit']) {
      const rush = createBossMechanics(wave, false, true)
      for (let step = 0; step < 2; step++) {
        for (let i = 0; i < 6; i++) rush.receive(1, i ? 'normal' : first)
        record(rush.preview)
        rush.strike(attack)
      }
    }
  }
  if (blood && id === 'dragon') {
    // Compare interrupted and uninterrupted breaths at every fury level.
    const fury = createBossMechanics(wave, false, true)
    fury.receive(1, 'normal', 500, 1000)
    for (let step = 0; step < 8; step++) {
      record(fury.preview)
      fury.receive(50, 'normal', 490 - step * 55, 1000)
      record(fury.preview)
      fury.strike(attack)
    }
  }
  const page = { hint: pattern.preview.hint, moves: [...moves.values()] }
  fieldStudies.set(key, page)
  return page
}

let selected
let lastDraw
let frameId
export function selectFoe(index, current) {
  const name = index === undefined ? current : roster[index]
  if (bestiary.entries.has(name)) selected = name
}

const hasCrest = name => rekindle.marks.some(id => HUNTS.find(t => t.id === id)?.name === name)
function huntNote(name) {
  const h = rekindle.hunt
  if (h?.name !== name || h.done) return ''
  return `<div class="quarry"><strong>Blood hunt</strong> ${h.clears.length}/2
    ${h.waves.map(n => '<b>' + (h.clears.includes(n) ? '✓ ' : '') + n + '</b>').join('')}
    <p>${h.challenge}</p></div>`
}

function indexGroup(names, title, boss) {
  const count = names.filter(name => bestiary.entries.has(name)).length
  const cells = names.map(name => {
    const entry = bestiary.entries.get(name)
    if (!entry) return `<span class="undiscovered" aria-label="Undiscovered ${boss ? 'boss' : 'creature'}">?</span>`
    return `<button data-do="foe:${roster.indexOf(name)}" aria-label="${name}" aria-pressed="${selected === name}">
      ${hasCrest(name) ? '<span class="blood-mark" aria-label="Hunt crest">' + icon('crown', 21) + '</span>' : ''}
      ${enemyBust(name)}${entry.beaten ? '<i aria-hidden="true"></i>' : ''}
    </button>`
  }).join('')
  return `<section><h3>${boss ? icon('crown', 25) : ''}${title}<small>${count} / ${names.length}</small></h3>
    <div class="specimens ${boss ? 'royals' : ''}">${cells}</div></section>`
}

export function bestiaryView() {
  const records = bestiary.entries
  if (!records.has(selected)) selected = records.keys().next().value
  if (!selected) return '<p>No encounters yet.</p>'
  const {seen, beaten, traits} = records.get(selected)
  const boss = BOSS_NAMES.includes(selected)
  const {hp, atk} = boss ? bossStats(seen) : enemyStats(seen)
  const route = rekindle.route
  const attack = roadAttack(atk)
  const pattern = boss ? study(seen, route) : null
  const extra = boss && (rekindle.count || rekindle.preview().ready) ? BLOOD_MOVES[selected] : null
  const moves = pattern?.moves ?? [{ label: 'Strike', clip: 'slash', min: attack, max: attack }]
  const zone = REGION_GATES.findLastIndex(n => seen >= n)
  const variants = AFFIXES.filter(a => traits.includes(a.id))
  return `<div class="field-guide">
    <div class="guide-index">${indexGroup(ENEMY_NAMES, 'Creatures', false)}${indexGroup(BOSS_NAMES, 'Bosses', true)}</div>
    <article class="folio${boss ? ' sovereign' : ''}" tabindex="0" aria-label="${selected}">
      <div class="habitat">
        <output class="move-power" aria-live="polite"></output>
        <canvas width="180" height="72" data-specimen="${selected}" data-biome="${zone}" aria-label="${selected}"></canvas>
        ${boss ? '<span>' + icon('crown', 24) + 'Boss</span>' : ''}
      </div>
      <div class="field-notes">
        <h3>${selected}${hasCrest(selected) ? '<small class="blood-title">Hunt crest</small>' : ''}</h3>
        ${huntNote(selected)}
        <div class="sighting"><span>Seen at wave ${seen}</span><span>${beaten ? 'Defeated at ' + beaten : 'Undefeated'}</span></div>
        <div class="vitals">${icon('heart', 21)} ${hp.toLocaleString('en-US')} HP ${icon('leftHand', 22)} ${atk} base ATK
          ${route === 'iron' ? '<strong class="iron-atk">Iron ' + attack + ' ATK</strong>' : ''}</div>
        <div class="moves">${moves.map((m,i)=>`<button data-do="demonstrate:${i}" data-clip="${m.clip}" data-power="${m.min === m.max ? m.max : m.min + '–' + m.max}" aria-label="Preview ${m.label}"><i></i>${m.label}</button>`).join('')}</div>
        <p>${pattern?.hint ?? notes[selected]}</p>
        ${extra ? `<div class="road-move${route === 'blood' ? ' on-road' : ''}">
          <strong>${extra.name}</strong><span>Blood Road${route === 'blood' ? ' active' : ''}</span>
          <p>${extra.hint}</p></div>` : ''}
        ${variants.length ? '<dl class="foe-traits">' + variants.map(a =>
          '<dt>' + a.label + '</dt><dd>' + a.desc + '</dd>').join('') + '</dl>' : ''}
      </div>
    </article>
  </div>`
}

const skies = [
  ['#624771','#ffa752','#ffedac','#864956','#563649','#322537','#8a714b'],
  ['#1d4157','#5bb999','#fff1b3','#317067','#204452','#102637','#629461'],
  ['#201f50','#568eca','#92f1ff','#3d497f','#2c325e','#1b1d40','#7082af'],
  ['#77385a','#f2a269','#ffdf94','#984e5c','#592c49','#301e3c','#b35a45'],
  ['#401d4d','#e94338','#ffb440','#892742','#601e35','#250f2a','#f35423'],
]
// A tiny landscape behind the actual combat sprite, painted once per page.
function backdrop(zone) {
  const layer = document.createElement('canvas')
  layer.width = 180
  layer.height = 72
  const c = layer.getContext('2d')
  const [top, horizon, sun, far, near, ink, rim] = skies[zone]
  const sky = c.createLinearGradient(0, 0, 0, 60)
  sky.addColorStop(0, top)
  sky.addColorStop(1, horizon)
  c.fillStyle = sky
  c.fillRect(0, 0, 180, 72)
  const rect = (x,y,w,h,color) => { c.fillStyle = color; c.fillRect(x|0,y|0,w|0,h|0) }
  for (let i=0; i<38; i++) rect(i*37%180,i*i%31,1,1,sun)
  if (zone !== 2) {
    for (let i=-14; i<=14; i++) {
      const w = Math.round(Math.sqrt(205-i*i))
      rect(127-w, 24+i, 2*w+1, 1, sun)
      if (zone === 4) rect(127-w,22+i,2*w+1,1,ink)
    }
  }
  for (let x=0; x<180; x+=2) {
    rect(x, 37+7*Math.cos(x/13)+2*Math.sin(x/3),2,40,far)
    rect(x, 44+6*Math.sin(x/12)-Math.abs(x-90)/12,2,35,near)
  }
  for (const side of [0,1]) {
    c.save()
    if (side) { c.translate(180,0); c.scale(-1,1) }
    for (let i=0; i<5; i++) {
      const x = i*11+side*3, y = 12+(i*17+side*11)%30
      const color = i%2 ? near : ink
      if (zone === 2) {
        for(let j=0;j<6;j++) rect(x+j,0,11-2*j,35-i*6+j*3,color)
        for(let j=0;j<5;j++) rect(x+j,y+12-j*2,9-2*j,36,j<3?near:rim)
      } else if (zone >= 3) {
        rect(x,y,10,50,color)
        rect(x+3,y-5,6,8,color)
        rect(x+2,y+5,2,6,horizon)
        if (zone===4) for(let j=0;j<10;j++) rect(x+4,y-4-j*2,2,2,color)
      } else {
        const tip = y-(zone===1?12:0)
        rect(x,tip+4,2,48,color)
        for(let j=0;j<5;j++) rect(x-j-1,tip+j*4,4+2*j,6,color)
      }
    }
    for(let x=0; x<90; x+=2) rect(x,60-Math.max(0,50-x)/4+Math.cos(x/4),2,25,ink)
    c.restore()
  }
  rect(48,61,84,5,near)
  rect(54,61,72,1,rim)
  rect(70,61,40,2,ink)
  for(let i=0;i<18;i++) rect(42+i*6,64+i%5,2+i%5,1,near)
  return layer
}

export function drawSpecimen(root, choice) {
  const canvas = root.querySelector('canvas[data-specimen]')
  if (!canvas || (canvas === lastDraw && choice === undefined)) return
  cancelAnimationFrame(frameId)
  lastDraw = canvas
  const c = canvas.getContext('2d')
  const name = canvas.dataset.specimen
  const layer = backdrop(Number(canvas.dataset.biome))
  const button = choice === undefined ? null : root.querySelector('[data-do="demonstrate:' + choice + '"]')
  const output = root.querySelector('.move-power')
  const move = button?.dataset.clip
  if (button) {
    // Keep the animation visible when a short phone needed to scroll to a move.
    canvas.closest('.folio').scrollTop = 0
    output.textContent = button.innerText + '  ' + button.dataset.power + ' ATK'
    root.querySelectorAll('.moves button').forEach(el => el.classList.toggle('demonstrating', el === button))
  }
  const duration = id => durations[id].reduce((sum, n) => sum + n, 0)
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const start = performance.now()
  let previous
  function animate(now) {
    if (!canvas.isConnected || !canvas.closest('dialog[open]')) return
    let age = Math.max(0, now-start)
    let clip = move || 'idle'
    if (age >= duration(clip)) {
      age -= duration(clip)
      clip = 'idle'
      age %= duration(clip)
    }
    let i=0
    while (age>=durations[clip][i]) age-=durations[clip][i++]
    if (reduced.matches) i=clip==='idle'?0:clip==='heavy'?6:4
    if (previous !== clip+i) {
      previous = clip+i
      c.drawImage(layer,0,0)
      paintFoe(c,name,{clip,frame:i},90,61,1)
    }
    if (!reduced.matches || clip !== 'idle') frameId=requestAnimationFrame(animate)
  }
  // Opening a dialog builds its contents before showModal().
  frameId = requestAnimationFrame(animate)
}
