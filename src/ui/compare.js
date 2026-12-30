import { animateLoadout } from './wardrobe.js'
import { icon } from './pixels.js'
import { equipmentManager as gear } from '../items/equipmentManager.js'
import { itemBox } from '../items/itemBox.js'
import { classManager, CLASS_DEFS } from '../core/classManager.js'
import { gameManager as game } from '../core/gameManager.js'
import { upgradeManager as upgrades } from '../core/upgradeManager.js'
import { tokenTreeManager as talents } from '../core/tokenTreeManager.js'
import { heroLevelManager as level } from '../core/heroLevelManager.js'

import { CLASS_ARMOR_TYPE } from '../items/itemData.js'
import { SET_BONUSES } from '../items/sets.js'
import { runeLabel } from '../items/runes.js'
import { hero } from '../combat/hero.js'
import { rekindle } from '../core/reforgeJourney.js'

const effects = {
  emberblade: '25% extra burn damage',
  thornmail: '60% damage reflection',
  daggers: 'double damage every third hit',
  hammer: '40% longer enemy attack delay (10% on bosses), +25 ms per swing',
  bloodaxe: '7% lifesteal',
  spear: '60% more damage above half enemy HP',
  maul: 'double damage every second hit',
  crown: '30% double-hit roll for 20% HP',
}
const plain = (s) => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;')
const arrow =
  '<svg aria-hidden="true" width="18" height="12" viewBox="0 0 18 12"><path fill="currentColor" d="M0 5h12V3h-2V1h3v2h2v2h2v2h-2v2h-2v2h-3V9h2V7H0Z"/></svg>'

// Mirror permanent hero stats. Temporary combat buffs must not change the offer.
function totals(loadout, cls) {
  const hp =
    60 +
    upgrades.getEffect('heroHp') +
    talents.getHpBonus() +
    level.getHpBonus() +
    (cls?.hpBonus ?? 0) +
    loadout.setHpBonus
  const base =
    5 +
    loadout.attackBonus +
    talents.getAttackBonus() +
    level.getAttackBonus() +
    upgrades.getEffect('flatDamage')
  const crown = loadout.hasUnique('crown')
  const normal = (1 - (cls?.critChance ?? 0)) * (1 - talents.getCritBonus() / 100)
  const regen = loadout.hpRegenBonus
  return {
    Attack: Math.round(
      base * talents.getDamageMultiplier() * (cls?.damageMultiplier ?? 1) * rekindle.damageMultiplier
    ),
    Defense: loadout.defenseBonus + (cls?.defenseBonus ?? 0) + talents.getDefenseBonus(),
    Health: Math.max(1, Math.round(hp * rekindle.hpMultiplier * (crown ? 0.8 : 1))),
    Critical: Math.round(100 * (1 - normal * (crown ? 0.7 : 1))),
    Lifesteal: Math.round(1000 * hero.healingMultiplier * (talents.getLifestealRatio() + loadout.lifestealBonus)) / 10,
    'Hit delay': loadout.hitDelay(
      1500 -
        upgrades.getEffect('attackSpeed') -
        talents.getAttackSpeedBonus() -
        level.getAttackSpeedBonus() -
        loadout.attackSpeedBonus -
        (cls?.attackSpeedBonus ?? 0)
    ),
    'HP/s': regen
      ? hero.healingMultiplier * Math.max(
          1,
          Math.round(regen * (1 + (upgrades.getEffect('regenRate') + talents.getRegenRateBonus()) / 100))
        )
      : 0,
    'Scrap limit': game.maxScraps - gear.maxScrapsBonus + loadout.maxScrapsBonus,
  }
}

const designs = { a: 'pair', b: 'quick', c: 'fitting' }
const previewKey = new URLSearchParams(globalThis.location?.search).get('compare')
const design = Object.hasOwn(designs, previewKey) ? designs[previewKey] : designs.a
const stats = { weapon: 'ATK', armor: 'DEF', ring: 'HP/s', bag: 'scrap' }
const symbols = {
  Attack: 'leftHand', Defense: 'rightHand', Health: 'heart', Critical: 'daggers',
  Lifesteal: 'bloodaxe', 'Hit delay': 'boots', 'HP/s': 'ring', 'Scrap limit': 'bag',
}

function extras(item) {
  return [
    [item.enchantment?.id, item.enchantment?.label],
    [item.affix?.id, runeLabel(item)],
  ].filter(([, text]) => text)
    .map(([type, text]) => `<small class="swap-effect">${icon({ type, tier: item.tier }, 16)}${plain(text)}</small>`)
    .join('')
}

function stamp(item, size) {
  return `<span class="swap-art">${icon(item, size)}<b class="t${/^[DCBAS]$/.test(item.tier) ? item.tier : ''}"><span class="sr-only">Tier </span>${plain(item.tier)}</b></span>`
}
function roll(item) {
  return `<span class="roll">+${item.value} ${stats[item.statKey]}</span>`
}

function portrait(item, label, fitting = false) {
  const title = `<span class="swap-label">${label}</span>`
  return `<div class="swap-piece">${fitting ? '' : title}${stamp(item, fitting ? 42 : 64)}
    <div>${fitting ? title : ''}<strong>${plain(item.name)}</strong>
    <div class="swap-meta">${item.armorType ? '<span>' + plain(item.armorType) + '</span>' : ''}${roll(item)}</div>
    ${extras(item)}</div></div>`
}

// Both preview poses are read-only. A native radio group supports touch,
// arrow keys and switching the outfit without committing the swap.
export function drawFitting(container, item) {
  const stage = container.querySelector('.swap-stage')
  if (!stage || stage.dataset.ready) return
  stage.dataset.ready = '1'
  const slots = gear.getSerializableState().slots
  const [before, after] = stage.querySelectorAll('canvas')
  animateLoadout(before, classManager.selectedClass, slots)
  animateLoadout(after, stage.dataset.after || null, { ...slots, [item.type]: item })
}

function pieces(mode, old, item, label, afterClass) {
  if (!old) return `<div class="swap-single">${portrait(item, label)}</div>`
  if (mode === 'fitting') {
    return `<div class="swap-stage" role="radiogroup" aria-label="Preview outfit" data-after="${Object.hasOwn(CLASS_DEFS, afterClass) ? afterClass : ''}">
      <div class="swap-figures" aria-hidden="true"><canvas width="392" height="456"></canvas><canvas width="392" height="456"></canvas></div>
      <label><input type="radio" name="outfit" value="old">${portrait(old, 'Equipped', true)}</label>
      <label><input type="radio" name="outfit" value="new" checked>${portrait(item, label, true)}</label>
    </div>`
  }
  if (mode === 'quick') {
    const same = old.name === item.name && old.tier === item.tier && old.armorType === item.armorType
    if (!same || old.enchantment || old.affix || item.enchantment || item.affix)
      return `<div class="swap-list">${portrait(old, 'Equipped', true)}${portrait(item, label, true)}</div>`
    return `<div class="swap-match">${stamp(item, 58)}
      <div><strong>${plain(item.name)}</strong>${item.armorType ? '<span>' + plain(item.armorType) + '</span>' : ''}</div>
      <div class="swap-rolls"><div><small>Equipped</small>${roll(old)}</div>${arrow}<div><small>${label}</small>${roll(item)}</div></div></div>`
  }
  return `<div class="swap-pair">${portrait(old, 'Equipped')}${arrow}${portrait(item, label)}</div>`
}

function changes(before, after) {
  return Object.entries(before).flatMap(([name, old]) => {
    const next = after[name]
    const delta = Math.round((next - old) * 10) / 10
    if (!delta) return []
    const percent = ['Critical', 'Lifesteal'].includes(name)
    const unit = percent ? '%' : name === 'Hit delay' ? 'ms' : ''
    const gain = name === 'Hit delay' ? delta < 0 : delta > 0
    const amount = (delta > 0 ? '+' : '−') + Math.abs(delta) + (percent ? ' pp' : unit)
    return [{ gain, html: `<div class="swap-stat"><span>${icon(symbols[name], 22)}${name}</span>
      <div>${old}${unit}<span class="sr-only"> to </span>${arrow}<b>${next}${unit}</b></div>
      <strong class="${gain ? 'swap-up' : 'swap-down'}">${amount}</strong></div>` }]
  })
}

export function compareView(item, fromStash, mode = fromStash ? 'pair' : design, reserved = null) {
  const old = gear.getSlot(item.type)
  // Reuse the actual equipment and class-deselection rules without mutating the live hero.
  const next = new gear.constructor()
  const preview = {
    selectedClass: classManager.selectedClass,
    forceDeselect() {
      this.selectedClass = null
    },
  }
  next.setClassManager(preview)
  next.loadState(gear.getSerializableState())
  next.equip(item)
  const cls = CLASS_DEFS[classManager.selectedClass]
  const loss = cls && !preview.selectedClass
  const rows = changes(totals(gear, cls), totals(next, CLASS_DEFS[preview.selectedClass]))
  const notes = []
  if (old?.unique !== item.unique) {
    if (old?.unique) notes.push(`<div class="swap-down">Lose ${effects[old.unique]}</div>`)
    if (item.unique) notes.push(`<div class="swap-up">Gain ${effects[item.unique]}</div>`)
  }
  let warning = ''
  if (old?.armorType !== item.armorType) {
    const lost = old?.armorType
    const was = lost && gear.countArmorType(lost)
    if (was === 2 || was === 4) {
      const detail = loss ? ' Lose ' + cls.name + ' and ' + cls.passive.split(' —')[0] + '.' : ''
      warning = `<div class="swap-warning">Lose ${lost} ${was}-piece bonus (${SET_BONUSES[lost][was]}).${detail}</div>`
    }
    const type = item.armorType
    if (type) {
      const count = next.countArmorType(type)
      if (count === 2 || count === 4) {
        const set = type[0].toUpperCase() + type.slice(1)
        const role = Object.keys(CLASS_ARMOR_TYPE).find((id) => CLASS_ARMOR_TYPE[id] === type)
        const unlock = count === 2 ? ', unlocks ' + CLASS_DEFS[role].name : ''
        notes.push(`<div class="swap-up">${set} ${count}/4 grants ${SET_BONUSES[type][count]}${unlock}</div>`)
      }
    }
  }
  const keep = !fromStash && !itemBox.get({ ...item, kept: true })
  // Keep actions in fixed positions. Only a direct downgrade or a threatened
  // set gets a safer default. Tradeoffs still need a decision by the player.
  const weaker = old && !notes.length && old.armorType === item.armorType &&
    rows.length && rows.every((change) => !change.gain)
  const preferKeep = keep && (warning || weaker)
  const equipStyle = warning ? 'sub swap-risk' : preferKeep || weaker ? 'sub' : 'primary'
  const equipLabel = loss ? 'Equip anyway' : reserved?.active != null
    ? 'Equip to preset ' + (reserved.active + 1) : mode === 'fitting' && old ? 'Equip new' : 'Equip'
  return `<section class="swap swap-${mode}-view">
    ${pieces(mode, old, item, fromStash ? 'Selected' : 'New', preview.selectedClass)}
    <div class="swap-stats" role="group" aria-label="Hero stats">${rows.map((row) => row.html).join('') || 'No stat changes'}</div>
    ${notes.length ? '<div class="swap-notes">' + notes.join('') + '</div>' : ''}
    ${warning}
    <div class="swap-choices">
      <button class="${equipStyle}" data-do="equip">${equipLabel}</button>
      ${keep ? '<button class="' + (preferKeep ? 'primary' : 'sub') + '" data-do="keep">' + icon('stash', 20) + ' Stash</button>' : ''}
      ${
        item.unique || reserved
          ? ''
          : `<button class="sub reforge" data-do="reroll" ${game.scraps < 2 ? 'disabled' : ''}>
        ${icon('forge', 18)}<span>Reforge${item.affix || item.enchantment ? '<small>Rerolls all stats</small>' : ''}</span>
        <span class="cost">${icon('scrap', 18)} 2<span class="sr-only"> scrap</span></span></button>`
      }
      ${reserved ? '' : `<button class="sub discard" data-do="drop">
        <svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true" shape-rendering="crispEdges">
          <path d="M6 1h4v1H6zM2 3h12v2H2zM3 6h2v7h6V6h2v8h-1v1H4v-1H3zM6 6h1v6H6zM9 6h1v6H9z"/>
        </svg>Discard
      </button>`}
    </div></section>`
}
