import { hero } from '../combat/hero.js'
import { heroAutoAttack as attack } from '../combat/heroAutoAttack.js'
import { gameManager as game } from '../core/gameManager.js'
import { classManager as classes, CLASS_DEFS } from '../core/classManager.js'
import { heroLevelManager as level } from '../core/heroLevelManager.js'
import { tokenTreeManager as talents, TOKEN_TREE } from '../core/tokenTreeManager.js'
import { skillTreeManager as skills } from '../core/skillTreeManager.js'
import { upgradeManager as upgrades, UPGRADES } from '../core/upgradeManager.js'
import { equipmentManager as gear } from '../items/equipmentManager.js'
import { icon } from './pixels.js'
import { CLASS_ARMOR_TYPE } from '../items/itemData.js'

const portraits = {
  knight: ['#eee2c8', '#b6b2b3', '#777588', '#c73723', '#ffbb55'],
  warrior: ['#fff1c2', '#efac5e', '#a25939', '#ab3128', '#fff498'],
  rogue: ['#aaeee3', '#52af9e', '#24736a', '#205948', '#b1ff87'],
  deathknight: ['#cfc4f8', '#8e75b8', '#55477f', '#523377', '#f76875'],
}

// A small heraldic bust with a separate crest for each class.
export function portrait(id = classes.selectedClass || 'knight') {
  const [light, metal, dark, cloth, eye] = portraits[id]
  const crest = gear.hasUnique('crown')
    ? '<path fill="#ffca76" d="M7 2h2v2h2V1h2v3h2V2h2v5H7z"/><path fill="#d87bff" d="M11 4h2v2h-2z"/>'
    : id === 'deathknight'
      ? '<path fill="#ded1fe" d="M3 2h2v4h4v3H5V8H3zM17 6h3V2h2v6h-2v1h-3z"/>'
      : id === 'rogue'
        ? `<path fill="${cloth}" d="M6 5h2V3h10v2h2v7h-2V9h-2V7h-6v2H6v5H4V7h2z"/>`
        : `<path fill="${cloth}" d="M2 4h2V2h8v1h2v3h-4V4H6v1H4v2H2z"/><path fill="#ff944a" d="M4 2h7v1H4z"/>`
  return `<svg class="hero-bust" aria-hidden="true" viewBox="0 0 24 24" shape-rendering="crispEdges">
    <path fill="${dark}" d="M4 5h16v15H4zM2 9h20v8H2z"/>
    <path fill="#0a111f" d="M7 6h2V5h7v1h2v2h2v9h-2v2h4v2h2v3H0v-4h3v-2h4v-2H5V9h2z"/>
    <path fill="${metal}" d="M7 9h1V7h2V6h5v1h2v2h2v3h-8v3H8v-1H7zM12 14h7v3h-2v2h-4v-2h-1z"/>
    <path fill="${light}" d="M8 9h1V8h2V7h3v1h-2v1h-2v2H8zM12 11h7v1h-7zM12 14h7v1h-7z"/>
    <path fill="${eye}" d="M12 12h3v1h-3zM17 12h2v1h-2z"/>
    <path fill="#151625" d="M14 15h1v3h-1zM16 15h1v3h-1z"/>
    <path fill="${cloth}" d="M6 15h2v1h3v2h2v2h5v2h-5v2H8v-5H5v-2H2v-2z"/>
    <path fill="${metal}" d="M2 21h2v-2h4v1h2v4H2zM18 20h3v2h2v2h-6v-3h1z"/>
    <path fill="${light}" d="M4 19h4v1H4zM2 21h2v2H2zM18 20h3v1h-3z"/>${crest}</svg>`
}

// Match combat rounding, including the last partial speed increase and the
// crown's health penalty. Previewing a point never writes to the player.
function training() {
  const hp =
    60 +
    upgrades.getEffect('heroHp') +
    talents.getHpBonus() +
    level.getHpBonus() +
    classes.getHpBonus() +
    gear.setHpBonus
  const nextHealth = Math.round((hp + 12) * (gear.hasUnique('crown') ? 0.8 : 1))
  const nextHit = Math.round(
    attack._rawDamage + 4 * talents.getDamageMultiplier() * classes.getDamageMultiplier()
  )
  const interval =
    1500 -
    upgrades.getEffect('attackSpeed') -
    talents.getAttackSpeedBonus() -
    level.getAttackSpeedBonus() -
    classes.getAttackSpeedBonus()
  const nextInterval = Math.round(Math.max(300, interval - 60) / classes.getBattleFrenzyMultiplier())
  const rate = (ms) => Math.round(100000 / ms) / 100
  const speed = rate(attack.intervalMs)
  const gain = rate(nextInterval) - speed
  return [
    ['power', 'Attack', 'leftHand', attack.damage, '+' + (nextHit - attack.damage)],
    ['vitality', 'Health', 'heart', hero.maxHp, '+' + (nextHealth - hero.maxHp)],
    ['quickness', 'Speed', 'boots', speed + '/s', interval <= 300 ? 'Max' : '+' + gain.toFixed(2) + '/s'],
  ]
    .map(
      ([key, name, sprite, value, change]) =>
        `<button data-do="stat:${key}" class="train-stat" ${!level.statPoints || change === 'Max' ? 'disabled' : ''}
      aria-label="Train ${name}, ${value}, ${change}">
      <span>${icon(sprite, 19)}${name}</span><b>${value}</b><em>${change}</em>
    </button>`
    )
    .join('')
}

function pathButton(name, action, symbol, currency, ready, status) {
  return `<button data-do="${action}" class="hero-branch ${ready ? 'available' : ''}"
    aria-label="${name}, ${status}${action === 'classes' ? '' : ', paid with ' + currency}">
    <span class="path-icon">${icon(symbol, 24)}${action !== 'classes' && symbol !== currency ? icon(currency, 12) : ''}</span>
    ${name}<small>${status}</small></button>`
}
function upgradePath() {
  const keys = Object.keys(UPGRADES)
  const ready = keys.filter((k) => upgrades.canBuy(k, game.essence)).length
  const price = Math.min(...keys.map((k) => upgrades.getCost(k)))
  const status = ready
    ? ready + ' available'
    : Number.isFinite(price)
      ? 'Need ' + (price - game.essence) + ' more'
      : 'Complete'
  return pathButton('Upgrades', 'perks', 'essence', 'essence', ready, status)
}
export function classAvailable() {
  return !classes.selectedClass && Object.values(CLASS_ARMOR_TYPE).some((t) => gear.isSetComplete(t))
}
function branch(name, action, currency, tree, keys) {
  if (action === 'classes') {
    const count = Math.max(...Object.values(CLASS_ARMOR_TYPE).map((t) => gear.countArmorType(t)))
    return pathButton(
      name,
      action,
      'daggers',
      'essence',
      classAvailable(),
      classAvailable() ? 'Choose class' : count + '/4 armor'
    )
  }
  const ready = keys.filter((k) => tree.canBuy(k)).length
  const prices = keys
    .filter((k) => !tree.isMaxed(k) && tree.prereqsMet(k) && (tree !== talents || tree.questGateMet(k)))
    .map((k) => tree.getCost(k))
  const missing = Math.min(...prices) - game[currency]
  const status = ready
    ? ready + ' available'
    : prices.length
      ? 'Need ' + missing + ' more'
      : keys.every((k) => tree.isMaxed(k))
        ? 'Complete'
        : 'Quest locked'
  const symbol = tree === talents ? 'tokens' : CLASS_DEFS[classes.selectedClass]?.icon || 'daggers'
  return pathButton(name, action, symbol, currency, ready, status)
}

function combatStats() {
  const steal = talents.getLifestealRatio() + classes.getDKLifestealBonus()
  return [
    ['Defense', hero.defense, 'rightHand'],
    ['Critical chance', Math.round(hero.critChance * 100) + '%', 'daggers'],
    ['Regeneration', hero.regen + ' HP/s', 'ring'],
    ['Life steal', Math.round(steal * 100) + '%', 'heart'],
  ]
}

function combatSummary() {
  return `<dl class="hero-combat" aria-label="Combat stats">${combatStats()
    .map(([label, value, symbol]) => `<div><dt>${icon(symbol, 20)}${label}</dt><dd>${value}</dd></div>`)
    .join('')}</dl>`
}

export function heroPanel() {
  const group = classes.selectedClass
  const need = level.xpForLevel(level.level)
  const points = level.statPoints
  return `<section class="hero-panel" aria-label="Hero progression">
    <div class="hero-id">${portrait(group || 'knight')}
      <div><div class="hero-title"><h2>${CLASS_DEFS[group]?.name || 'Knight'}</h2>
        <button data-do="stats">Stats ›</button></div>
        <div class="hero-exp"><b>Level ${level.level}</b><span>${Math.floor(level.xp)} / ${need} XP</span></div>
        <div class="hero-meter"><i style="width:${(100 * level.xp) / need}%"></i></div>
      </div>
    </div>
    ${combatSummary()}
    <div class="hero-training">
      <div class="hero-title"><h3>Train</h3><b>${points} ${points === 1 ? 'point' : 'points'}</b>
        </div>
      <div class="hero-choices">${training()}</div>
    </div>
    <div class="hero-paths">
      ${branch('Talents', 'tree', 'tokens', talents, Object.keys(TOKEN_TREE))}
      ${branch(
        group ? 'Class skills' : 'Class',
        group ? 'skills' : 'classes',
        'essence',
        skills,
        skills.nodesForClass(group).map(([key]) => key)
      )}
      ${upgradePath()}
    </div>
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
    <h3>Training</h3><p>Attack ${level.stats.power}, health ${level.stats.vitality}, speed ${level.stats.quickness}</p>`
}
