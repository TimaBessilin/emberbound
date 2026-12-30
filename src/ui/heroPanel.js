import { rekindle } from '../core/reforgeJourney.js'
import { hero } from '../combat/hero.js'
import { heroAutoAttack as attack } from '../combat/heroAutoAttack.js'
import { classManager as classes, CLASS_DEFS } from '../core/classManager.js'
import { heroLevelManager as level } from '../core/heroLevelManager.js'
import { tokenTreeManager as talents } from '../core/tokenTreeManager.js'
import { upgradeManager as upgrades } from '../core/upgradeManager.js'
import { equipmentManager as gear } from '../items/equipmentManager.js'
import { icon } from './pixels.js'
import { bust, renderPose } from '../scene/knights/roster.js'
import { portraitCell } from '../scene/cells.js'

export function portrait(id = classes.selectedClass || 'knight') {
  return bust(id, id === (classes.selectedClass || 'knight') ? gear.getSlot('helmet') : null)
}

// Match combat rounding, including the last partial speed increase and the
// crown's health penalty. Previewing a point never writes to the player.
function attributes() {
  const hp =
    60 +
    upgrades.getEffect('heroHp') +
    talents.getHpBonus() +
    level.getHpBonus() +
    classes.getHpBonus() +
    gear.setHpBonus
  const nextHealth = Math.round((hp + 12) * rekindle.hpMultiplier * (gear.hasUnique('crown') ? 0.8 : 1))
  const base =
    5 + gear.attackBonus + talents.getAttackBonus() + level.getAttackBonus() + upgrades.getEffect('flatDamage')
  const nextHit = Math.round(
    (base + 4) * talents.getDamageMultiplier() * classes.getDamageMultiplier() * rekindle.damageMultiplier
  )
  const interval =
    1500 -
    upgrades.getEffect('attackSpeed') -
    talents.getAttackSpeedBonus() -
    level.getAttackSpeedBonus() -
    gear.attackSpeedBonus -
    classes.getAttackSpeedBonus()
  const nextInterval = Math.round(gear.hitDelay(interval - 60) / classes.getBattleFrenzyMultiplier())
  const rate = (ms) => Math.round(100000 / ms) / 100
  const speed = rate(attack.intervalMs)
  return [
    ['power', 'Attack', 'leftHand', attack.damage, nextHit],
    ['vitality', 'Health', 'heart', hero.maxHp, nextHealth],
    ['quickness', 'Speed', 'boots', speed, interval <= 300 ? null : rate(nextInterval)],
  ]
}

const plus = '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 12 12" shape-rendering="crispEdges"><path fill="currentColor" d="M5 1h2v4h4v2H7v4H5V7H1V5h4Z"/></svg>'
const arrow = '<svg aria-hidden="true" width="16" height="12" viewBox="0 0 16 12"><path fill="currentColor" d="M1 5h10L8 2h3l4 4-4 4H8l3-3H1Z"/></svg>'

function attribute([key, name, symbol, value, next], layout) {
  const speed = key === 'quickness'
  const unit = speed ? '/s' : ''
  const capped = next == null
  const active = level.statPoints > 0 && !capped
  const increase = capped ? 'Max' : '+' + (speed ? (next - value).toFixed(2) : next - value) + unit
  const label = capped ? name + ' at maximum' : 'Increase ' + name + ' from ' + value + unit + ' to ' + next + unit + ' for 1 point'
  const preview = layout === 'ledger' && !capped ? arrow + '<em>' + next + unit + '</em>' : '<em>' + increase + '</em>'
  return `<div class="attribute ${active ? 'can-spend' : ''}">
    <span>${icon(symbol, 24)}${name}</span><b>${value}${unit}</b>${preview}
    <button class="add-point" data-do="stat:${key}" ${active ? '' : 'disabled'} aria-label="${label}">${plus}</button>
  </div>`
}

// Use the equipped character's actual idle pose. Cache the pixel paths across
// combat refreshes, but never reuse the artwork after changing the loadout.
function figure(group) {
  const slots = gear.getSerializableState().slots
  const sprite = portraitCell('sheet:' + group + JSON.stringify(slots), () => renderPose(group, slots), 3, 0, 62, 'hero-figure')
  return `<div class="hero-banner">${sprite}</div>`
}

function combatStats() {
  const steal = hero.lifesteal * hero.healingMultiplier
  return [
    ['Defense', hero.defense, 'rightHand'],
    ['Critical chance', Math.round(hero.critChance * 100) + '%', 'daggers'],
    ['Regeneration', hero.regen * hero.healingMultiplier + ' HP/s', 'ring'],
    ['Life steal', Math.round(steal * 1000) / 10 + '%', 'heart'],
  ]
}

function combatRows() {
  return combatStats().map(([label, value, symbol]) =>
    `<div class="attribute passive"><span>${icon(symbol, 24)}${label}</span><b>${value}</b></div>`
  ).join('')
}

function combatSummary() {
  return `<dl class="hero-combat" aria-label="Combat stats">${combatStats()
    .map(([label, value, symbol]) => `<div><dt>${icon(symbol, 20)}${label}</dt><dd>${value}</dd></div>`)
    .join('')}</dl>`
}

export function heroPanel(layout = 'ledger') {
  const group = classes.selectedClass
  const need = level.xpForLevel(level.level)
  const points = level.statPoints
  return `<section class="hero-panel hero-${layout}" aria-label="Hero progression">
    <div class="hero-id">${layout === 'standard' ? figure(group) : portrait(group || 'knight')}
      <div><div class="hero-title"><h2>${CLASS_DEFS[group]?.name || 'Knight'}</h2>
        <button data-do="stats">Stats ›</button></div>
        <div class="hero-exp"><b>Level ${level.level}</b><span>${Math.floor(level.xp)} / ${need} XP</span></div>
        <div class="hero-meter"><i style="width:${(100 * level.xp) / need}%"></i></div>
        <div class="hero-gear">Gear <b>+${gear.attackBonus} ATK</b><b>+${gear.defenseBonus} DEF</b></div>
      </div>
    </div>
    ${layout === 'standard' ? combatSummary() : ''}
    <div class="attributes">
      <div class="hero-title"><b aria-live="polite">${points} stat ${points === 1 ? 'point' : 'points'}</b>
        <button data-do="respec" ${level.spentPoints ? '' : 'disabled'}>Reset</button>
      </div>
      <div class="hero-choices">${attributes().map((stat) => attribute(stat, layout)).join('')}
        ${layout === 'ledger' ? combatRows() : ''}
      </div>
    </div>
    ${layout === 'crests' ? combatSummary() : ''}
  </section>`
}

export function statsView() {
  const rows = [
    ['Attack', attack.damage],
    ['Max health', hero.maxHp],
    ['Attack interval', attack.intervalMs + ' ms'],
    ...combatStats(),
  ]
  return `<div class="hero-attributes">${rows
    .map(([key, value]) => `<div class="row">${key}<strong>${value}</strong></div>`)
    .join('')}</div>
    <h3>Points spent</h3><p>Attack ${level.stats.power}, health ${level.stats.vitality}, speed ${level.stats.quickness}</p>`
}
