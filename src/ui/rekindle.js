import { LAST_WAVE } from '../core/balance.js'
import { gameManager as game } from '../core/gameManager.js'
import { classManager, CLASS_DEFS } from '../core/classManager.js'
import { BLOOD_REWARD, rekindle } from '../core/reforgeJourney.js'
import { BOSS_NAMES, BLOOD_MOVES, bossNameForWave, createBossMechanics } from '../combat/bossMechanics.js'
import { presets } from '../items/presets.js'
import { LEGACY_EFFECTS } from '../combat/legacy.js'
import { equipmentManager } from '../items/equipmentManager.js'
import { UNIQUE_ITEMS } from '../items/itemData.js'
import { enemyBust } from '../scene/foes/roster.js'
import { icon } from './pixels.js'

const runes = { might: 'Attack', vigor: 'Health', haste: 'Speed' }
const triggers = {
  warrior: 'On riposte',
  rogue: 'On the strike after a dodge',
  deathknight: 'On every third skeleton volley',
}
const roads = {
  standard: { title: 'Standard', banner: 'map', reward: 'Normal rewards', risk: 'No modifiers' },
  iron: { title: 'Iron', banner: 'rightHand', reward: '+30% boss essence', risk: 'Enemy attack +40%', coin: 'essence', gain: '+30%' },
  hollow: { title: 'Hollow', banner: 'skull', reward: '+30% quest tokens', risk: 'Half healing in combat', coin: 'tokens', gain: '+30%' },
  blood: { title: 'Blood', banner: 'bossMark', reward: '+' + BLOOD_REWARD + ' embers for clearing 900', risk: 'Extra boss abilities', coin: 'ember', gain: '+' + BLOOD_REWARD },
}
const blank = () => ({ legacy: null, hunt: null, shortcut: false, route: null, preset: null })
let foe = 0
let preparing = false
let leaving = false
let draft = blank()

export function resetLeave() {
  leaving = false
}

// Only ignite commits the draft. Closing the sheet never spends an ember.
export function resetDraft() {
  draft = blank()
  foe = 0
  preparing = false
}
export function preparingGear() {
  return preparing && typeof matchMedia !== 'undefined' && matchMedia('(max-width: 779px)').matches
}
export function getDraft() {
  return { ...draft }
}
export function pickDraft(key) {
  if (key === 'leave' || key === 'stay') {
    leaving = key === 'leave'
  } else if (key.startsWith('legacy-')) {
    const id = key.slice(7)
    if (id === 'none' || id === draft.legacy) draft.legacy = null
    else if (rekindle.weapons.includes(id) && loadoutPreview().weapon?.unique !== id) draft.legacy = id
  } else if (key.startsWith('hunt-') && rekindle.count >= 1) {
    const id = key.slice(5)
    if (id === 'none' || rekindle.hunts.some(h => h.id === id)) draft.hunt = id === 'none' || id === draft.hunt ? null : id
  } else if (key.startsWith('route-')) {
    const route = key.slice(6)
    if (Object.hasOwn(roads, route)) draft.route = route === 'standard' ? null : route
  } else if (key === 'road-1' || (key === 'road-220' && rekindle.getLevel('shortcut'))) {
    draft.shortcut = key === 'road-220'
    foe = 0
  } else if (/^boss-[0-5]$/.test(key)) {
    foe = Number(key.at(-1))
  } else if (/^preset-[012]$/.test(key)) {
    const n = Number(key.at(-1))
    if (presets.entries[n] && presets.preview(presets.entries[n]).ready) draft.preset = n
  } else if (key === 'preset-current') {
    draft.preset = null
  } else if (key === 'prepare' || key === 'routes') {
    preparing = key === 'prepare'
  }
  if (key.startsWith('preset-') && draft.legacy && draft.legacy === loadoutPreview().weapon?.unique) draft.legacy = null
}

function imprintStatus(id, role = classManager.selectedClass, weapon = equipmentManager.getSlot('leftHand')) {
  const trigger = triggers[role]
  const state = !weapon || weapon.unique === id ? 'Equip a different weapon to activate'
    : trigger ? trigger + ', 6s cooldown' : 'Choose a class to activate'
  return `<div class="fire-effect"><strong>${UNIQUE_ITEMS[id].name}</strong> ${LEGACY_EFFECTS[id]}<small>${state}</small></div>`
}

function temperView() {
  const { legacy, nextTemper, temperReady, tempers } = rekindle
  if (!legacy) return ''
  const rank = tempers.length
  const power = tempers.filter(t => t === 'power').length
  const heal = rank - power
  const bonuses = [power && '+' + (25 * power) + '% imprint damage', heal && 'Heal ' + (3 * heal) + '% max HP'].filter(Boolean)
  return `<section class="fire-chapter">
    <h4>Imprint <small>${rank}/2 tempers</small></h4>
    <div class="fire-line">${icon(legacy, 40)}${imprintStatus(legacy)}</div>
    ${rank ? '<div class="fire-stamps">' + bonuses.join(', ') + '</div>' : ''}
    ${temperReady ? `<div class="fire-cost">Temper for ${icon('scrap', 20)} 10 <small>${game.scraps} held</small></div>
    <div class="fire-options">${['power','heal'].map(t => `<button data-do="temper:${t}" ${game.scraps < 10 ? 'disabled' : ''}>
      ${t === 'power' ? icon('might', 24) + 'Power +25%' : icon('vigor', 24) + 'Heal 3% HP'}
    </button>`).join('')}</div>` : nextTemper ? `<small>Temper at wave ${nextTemper}</small>` : ''}
  </section>`
}

function huntView() {
  const { hunt, runeReady, rune } = rekindle
  if (!hunt && !runeReady && !rune) return ''
  return `<section class="fire-chapter">
    ${hunt ? `<h4>Blood hunt <small>${hunt.done ? 'Complete' : hunt.clears.length + '/2 wins'}</small></h4>
    <div class="fire-line">${enemyBust(hunt.name)}<span><strong>${hunt.name}</strong> ${hunt.done ? '' : hunt.challenge}
      <span class="hunt-track">${hunt.waves.map(w => hunt.clears.includes(w) ? `<b>✓ ${w}</b>` : `<span>${w}</span>`).join('')}</span></span>
    </div>` : ''}
    ${runeReady ? `<div class="fire-cost">Pick a rune for your next A or S craft</div>
      <div class="fire-options">${Object.entries(runes).map(([id,name]) => `<button data-do="rune:${id}">${icon(id, 22)}${name}</button>`).join('')}</div>`
    : rune ? `<div class="fire-cost">${icon(rune,24)}${runes[rune]} rune for the next A or S craft</div>` : ''}
  </section>`
}

function upgradeView() {
  return rekindle.upgrades().map(({ id, name, icon: key, level, maxLevel, cost, desc }) =>
    `<button class="coal" data-do="coal:${id}" ${cost > rekindle.embers ? 'disabled' : ''}>
      ${icon(key, 30)}<span><strong>${name}</strong> ${maxLevel === 1 ? '' : '<small>' + level + '/' + maxLevel + '</small>'}<small>${desc}${maxLevel === 1 ? '' : ' per rank'}</small></span>
      <b>${level === maxLevel ? (maxLevel === 1 ? 'Owned' : 'Max') : icon('ember', 20) + cost}</b>
    </button>`
  ).join('')
}

function leaveAction(blocked) {
  if (game.roadCleared) return ''
  if (!leaving) return `<button class="sub" data-do="plan:leave" ${blocked ? 'disabled' : ''}>Return to standard</button>`
  return `<div class="leave-check"><small>End both the bonus and the challenge for this journey?</small>
    <div class="fire-options"><button data-do="plan:stay">Stay</button>
      <button data-do="leaveRoute" ${blocked ? 'disabled' : ''}>${blocked ? 'Finish encounter' : 'Leave road'}</button></div></div>`
}

export function hearthView(blocked) {
  const { cleared, reward, next, ready } = rekindle.preview()
  const { count, embers, bestWave, route } = rekindle
  const target = Math.min(next, LAST_WAVE)
  const from = ready ? next - 40 : 0
  const hint = cleared === LAST_WAVE ? 'Road complete' : next > LAST_WAVE ? 'Final boss at ' + LAST_WAVE
    : (ready ? '+1 ember' : '3 embers') + ' at ' + next
  const path = roads[route]
  const current = (path ? `<section class="fire-chapter active-road">
      ${icon(path.banner, 36)}<div><strong>${path.title} Road</strong><small class="road-risk">${path.risk}</small>
      <b>${icon(path.coin, 20)}${route === 'blood' && rekindle.bloodPaid ? '+' + rekindle.bloodReward + ' embers earned' : path.reward}</b></div>
      ${leaveAction(blocked)}
    </section>` : '') + temperView() + huntView()
  return `<section class="hearth ${current ? 'fire-active' : ''}">
    <div class="ember-bed">
      <div>${icon('ember', 48)}<h3>${embers} ${embers === 1 ? 'ember' : 'embers'}</h3></div>
      <div>Journey ${count + 1}<small>Best wave ${bestWave}</small></div>
    </div>
    <div class="fire-journey">
      <div>
        <div class="coal-track"><span>${cleared ? 'Wave ' + cleared + ' cleared' : 'Wave 1'}</span><strong>${hint}</strong></div>
        <div class="bar"><i style="width:${100 * (cleared - from) / (target - from)}%"></i></div>
        ${rekindle.ashBlessing ? '<small class="fire-blessing">Ash blessing grants +12% attack and class damage this journey.</small>' : ''}
      </div>
      ${ready ? `<button class="primary wide" data-do="confirmFire" ${blocked ? 'disabled' : ''}>${blocked ? 'Finish encounter' : 'Rekindle +' + reward + ' embers'}</button>` : ''}
      ${count === 0 ? '<small>Choose a road and imprint a relic. Keep your hero, gear and forge.</small>' : ''}
    </div>
    ${current ? '<div class="fire-current">' + current + '</div>' : ''}
    <div class="fire-upgrades"><h4>Permanent upgrades</h4>${upgradeView()}</div>
  </section>`
}

function option(key, current, body, name = '') {
  return `<button data-do="plan:${key}" aria-pressed="${current}" ${name ? `aria-label="${name}"` : ''}>${body}</button>`
}

function clearOption(key, label) {
  return draft[key] ? `<button data-do="plan:${key}-none" aria-label="Clear ${label}">Clear</button>`
    : '<small>Optional</small>'
}

function planLegacy(loadout) {
  const { legacy } = draft
  const weapons = rekindle.weapons
  const carried = loadout.weapon?.unique
  const hint = weapons.includes(carried)
    ? UNIQUE_ITEMS[carried].name + ' is equipped. Pick a different relic.'
    : 'Echo a relic on class attacks.'
  if (!weapons.length) return '<section><h4>Imprint</h4><small>Learn a relic weapon blueprint to carry its effect into a new journey.</small></section>'
  return `<section>
    <h4>Imprint ${clearOption('legacy', 'imprint')}</h4>
    <div class="fire-options fire-weapons">
      ${weapons.map(id => id === carried
        ? `<button disabled aria-label="${UNIQUE_ITEMS[id].name}, equipped" data-do="plan:legacy-${id}">${icon(id, 36)}</button>`
        : option('legacy-' + id, legacy === id, icon(id, 36), UNIQUE_ITEMS[id].name)).join('')}
    </div>
    <div aria-live="polite">${legacy ? imprintStatus(legacy, loadout.role, loadout.weapon) : '<small>' + hint + '</small>'}</div>
  </section>`
}

function planHunt() {
  const hunts = rekindle.hunts
  if (!hunts.length) {
    const hint = rekindle.runeReady ? 'Choose a rune at the hearth and forge an A or S item to hunt again.'
      : rekindle.rune ? 'Forge an A or S item to use your rune and hunt again.'
        : 'Defeat bosses to unlock hunt targets.'
    return '<section><h4>Blood hunt</h4><small>' + hint + '</small></section>'
  }
  const hunt = hunts.find(h => h.id === draft.hunt)
  return `<section>
    <h4>Blood hunt ${clearOption('hunt', 'hunt')}</h4>
    <div class="fire-options fire-hunts">
      ${hunts.map(h => option('hunt-' + h.id, h.id === draft.hunt, enemyBust(h.name) + `<span>${h.name}<small>${h.waves.join(' / ')}</small></span>`)).join('')}
    </div>
    <small aria-live="polite">${hunt ? hunt.challenge + ' ' : ''}Win 2 of 3 for a crest and rune.</small>
  </section>`
}

function startingPoint() {
  if (!rekindle.getLevel('shortcut')) return ''
  return `<section class="road-start">
    <h4>Start at</h4>
    <div class="fire-options">
      ${option('road-1', !draft.shortcut, 'Wave 1')}
      ${option('road-220', draft.shortcut, 'Wave 220')}
    </div>
    <small>${draft.shortcut ? 'No loot or XP for the skipped waves.' : 'Travel the whole road.'}</small>
  </section>`
}

function loadoutPreview() {
  if (draft.preset === null) return { role: classManager.selectedClass, weapon: equipmentManager.getSlot('leftHand'), stats: equipmentManager, ready: true }
  const saved = presets.entries[draft.preset]
  if (!saved) return { ready: false }
  const { pieces, stats, ready } = presets.preview(saved)
  return { role: saved.id, weapon: pieces.leftHand, stats, ready }
}

function planGear(loadout) {
  const { role, weapon, stats, ready } = loadout
  const weaponName = weapon ? UNIQUE_ITEMS[weapon.unique]?.name || 'Sword' : 'Unarmed'
  const kits = presets.entries.map((entry, i) => {
    if (!entry || i === presets.active) return ''
    const details = presets.preview(entry)
    const label = CLASS_DEFS[entry.id]?.name || 'Mixed'
    const state = details.ready ? label : 'Missing gear'
    return `<button data-do="plan:preset-${i}" aria-pressed="${i === draft.preset}" ${details.ready ? '' : 'disabled'}>
        ${icon(entry.id || 'gear', 22)} ${i + 1}<small>${state}</small></button>`
  }).join('')
  const worn = presets.active ?? -1
  const chosen = draft.preset !== null ? 'Preset ' + (draft.preset + 1) : worn >= 0 ? 'Wearing preset ' + (worn + 1) : 'Worn'
  const wornItems = Object.values(equipmentManager.getSerializableState().slots).filter(Boolean)
  return `<section class="fire-equipment">
    <h4>Equipment <small>${chosen}</small></h4>
    ${kits ? '<div class="fire-options battle-kits">' + option('preset-current', draft.preset === null, icon('gear', 22) + '<small>Current</small>') + kits + '</div>' : ''}
    ${!kits && wornItems.length ? '<div class="road-outfit">' + wornItems.map(item => icon(item, 38)).join('') + '</div>' : ''}
    <div class="embark-hero" aria-live="polite">${ready ? `
      ${icon(weapon || 'leftHand', 34)} <strong>${CLASS_DEFS[role]?.name || 'Mixed'}<small>${weaponName}</small></strong>
      <span>+${stats.attackBonus} ATK</span><span>+${stats.defenseBonus} DEF</span>` : 'Preset unavailable. Choose another outfit.'}</div>
  </section>`
}

function milestones() {
  const start = draft.shortcut ? 220 : 5
  const checkpoint = start + foe * 5
  const name = bossNameForWave(checkpoint)
  const move = draft.route === 'blood' ? BLOOD_MOVES[name] : null
  const hint = move?.hint ?? createBossMechanics(checkpoint).preview.hint
  const lineup = BOSS_NAMES.map((_, i) => {
    const wave = start + i * 5
    const boss = bossNameForWave(wave)
    return option('boss-' + i, foe === i, enemyBust(boss) + '<small>' + wave + '</small>', boss + ', wave ' + wave)
  }).join('')
  return `<section class="route-guards"><h4>Bosses <small>Opening cycle</small></h4>
    <div class="fire-options guard-line">${lineup}</div>
    <div class="guard-notes" aria-live="polite">
      <strong>${name}</strong>${move ? '<b>' + move.name + '</b>' : ''}
      <small>${hint}</small>
    </div>
  </section>`
}

function planRoad() {
  const pick = draft.route || 'standard'
  const current = roads[pick]
  const choices = Object.entries(roads).map(([id, r]) => option('route-' + id, pick === id,
    `<span class="pennon pennon-${id}">${icon(r.banner, 34)}</span>${r.title}
      <small>${r.coin ? icon(r.coin, 19) + r.gain : 'Normal'}</small>`,
    `${r.title} Road, ${r.risk}, ${r.reward}`)).join('')
  return `<section class="road-choice">
    <h4>Choose a road</h4>
    <div class="fire-options road-standards">${choices}</div>
    <div class="road-terms" aria-live="polite"><strong${draft.route ? ' class="road-risk"' : ''}>${current.risk}</strong><b>${current.reward}</b></div>
  </section>${milestones()}${startingPoint()}`
}

export function confirmFire(blocked) {
  const { reward } = rekindle.preview()
  const loadout = loadoutPreview()
  const road = roads[draft.route || 'standard'].title + ' Road'
  return `<section class="fire-plan ${preparing ? 'is-preparing' : 'is-planning'}">
    <div class="fire-roads">${planRoad()}</div>
    <div class="fire-loadout">
      ${planGear(loadout)}
      ${planLegacy(loadout)}
      ${rekindle.count >= 1 ? planHunt() : ''}
    </div>
    <div class="fire-start">
      <button class="primary prepare-loadout" data-do="plan:prepare">${rekindle.count >= 1 ? 'Gear &amp; hunt' : 'Prepare gear'} ›</button>
      <small>Journey effects reset on <strong>${road}</strong>. Keep your hero, gear, forge${rekindle.runeReady || rekindle.rune ? ', rune' : ''} and currencies.</small>
      <button class="primary" data-do="ignite" ${blocked || !reward || !loadout.ready ? 'disabled' : ''}>
        ${blocked ? 'Finish encounter first' : 'Start at wave ' + (draft.shortcut ? 220 : 1) + icon('ember', 24) + '+' + reward}
      </button>
    </div>
  </section>`
}

// The brazier stays lit between journeys. The count is spendable currency,
// never the previewed reward for starting another run.
export function rekindleButton() {
  const { ready } = rekindle.preview()
  const balance = rekindle.embers
  const temper = rekindle.temperReady && game.scraps >= 10
  const rune = rekindle.runeReady
  const available = (ready ? ', new journey available' : '') + (temper ? ', temper available' : '') + (rune ? ', rune available' : '')
  return `<button class="rekindle${available ? ' kindled' : ''}" data-do="hearth" aria-haspopup="dialog"
    aria-label="Rekindle, ${balance} ${balance === 1 ? 'ember' : 'embers'}${available}">
    <svg aria-hidden="true" viewBox="0 0 26 26" width="39" height="39" shape-rendering="crispEdges">
      <path fill="#fa8d36" d="M4 6h1v2H4zm15-3h1v2h-1zM9 3h1v1H9zm13 6h1v1h-1z"/>
      <path fill="#a62e1d" d="M5 16v-5h2V7h2v2h1V6h2V4h1V1h2v3h2v4h2V6h1v4h2v6z"/>
      <path fill="#ff6525" d="M6 16v-4h2V9h1v2h2V7h2V5h1V3h1v2h1v4h1v2h1V9h2v3h1v4z"/>
      <path fill="#ffbd35" d="M8 16v-4h2v1h2V9h1V7h2v4h1v2h2v-2h1v5z"/>
      <path fill="#fff2aa" d="M11 16v-2h2v-3h1v2h1v1h1v2z"/>
      <path fill="#120e19" d="M1 14h24v4h-2v2h-2v2h-4v1h2v2H7v-2h2v-1H5v-2H3v-2H1z"/>
      <path fill="#914b2b" d="M2 15h22v2h-2v2h-2v2h-5v2h3v1H8v-1h3v-2H6v-2H4v-2H2z"/>
      <path fill="#f2ad54" d="M2 15h22v1H2zm2 2h2v2H4zm16 0h2v2h-2zm-9 4h4v1h-4zm-3 2h8v1H8z"/>
      <path fill="#302435" d="M6 17h14v2h-2v1H8v-1H6z"/>
      <path fill="#ff6b20" d="M8 17h2v2H8zm4 0h2v3h-2zm4 0h2v2h-2z"/>
      <path fill="#fff4ad" d="M3 15h9v1H3zm9 2h2v1h-2zm8-2h2v1h-2z"/>
    </svg><span>Rekindle</span>${balance ? '<b>' + balance + '</b>' : ''}
  </button>`
}
