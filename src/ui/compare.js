import { missingArmor } from './wardrobe.js'
import { icon } from './pixels.js'
import { equipmentManager as gear } from '../items/equipmentManager.js'
import { itemBox } from '../items/itemBox.js'
import { classManager, CLASS_DEFS } from '../core/classManager.js'
import { gameManager as game } from '../core/gameManager.js'
import { upgradeManager as upgrades } from '../core/upgradeManager.js'
import { tokenTreeManager as talents } from '../core/tokenTreeManager.js'
import { heroLevelManager as level } from '../core/heroLevelManager.js'

const bonuses = { heavy: '15 defense', light: '20 attack', death: '30 HP' }
const effects = {
  emberblade: '25% extra burn damage',
  thornmail: '60% damage reflection',
  daggers: 'double damage every third hit',
  hammer: '40% longer enemy attack delay',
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
    Attack: Math.round(base * talents.getDamageMultiplier() * (cls?.damageMultiplier ?? 1)),
    Defense: loadout.defenseBonus + (cls?.defenseBonus ?? 0) + talents.getDefenseBonus(),
    Health: Math.max(1, Math.round(hp * (crown ? 0.8 : 1))),
    Critical: Math.round(100 * (1 - normal * (crown ? 0.7 : 1))),
    'Hit delay': Math.max(
      300,
      1500 -
        upgrades.getEffect('attackSpeed') -
        talents.getAttackSpeedBonus() -
        level.getAttackSpeedBonus() -
        (cls?.attackSpeedBonus ?? 0)
    ),
    'HP/s': regen
      ? Math.max(
          1,
          Math.round(regen * (1 + (upgrades.getEffect('regenRate') + talents.getRegenRateBonus()) / 100))
        )
      : 0,
    'Scrap limit': game.maxScraps - gear.maxScrapsBonus + loadout.maxScrapsBonus,
  }
}

function portrait(item, label, slot, showRoll) {
  const meta =
    item &&
    [
      item.tier + ' tier',
      item.armorType,
      showRoll && '+' + item.value + ' def',
      item.enchantment?.label,
    ].filter(Boolean)
  return `<div class="swap-piece"><span>${label}</span>
    ${icon(item?.unique || slot, 50)}
    <strong>${item ? plain(item.name) : 'Empty slot'}</strong>
    ${meta ? '<small>' + meta.map(plain).join(' / ') + '</small>' : ''}</div>`
}

function changes(before, after) {
  return Object.entries(before)
    .map(([name, old]) => {
      const next = after[name]
      const delta = next - old
      if (!delta) return ''
      const unit = name === 'Critical' ? '%' : name === 'Hit delay' ? 'ms' : ''
      const gain = name === 'Hit delay' ? delta < 0 : delta > 0
      return `<div class="swap-stat"><span>${name}</span><span>${old}${unit}</span>${arrow}<b>${next}${unit}</b>
      <strong class="${gain ? 'swap-up' : 'swap-down'}">${delta > 0 ? '+' : '−'}${Math.abs(delta)}${name === 'Critical' ? ' pp' : unit}</strong></div>`
    })
    .join('')
}

export function compareView(item, fromStash) {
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
    if (old?.armorType && gear.isSetComplete(old.armorType)) {
      warning = `<div class="swap-warning">Breaks the ${old.armorType} set (−${bonuses[old.armorType]}).${
        loss ? ' Lose ' + cls.name + ' and ' + cls.passive.split(' —')[0] + '.' : ''
      }</div>`
    }
    const type = item.armorType
    if (type) {
      const count = next.countArmorType(type)
      const set = type[0].toUpperCase() + type.slice(1) + ' set'
      notes.push(
        count === 4
          ? `<div class="swap-up">${set} complete! +${bonuses[type]}</div>`
          : `<div>${set} ${count}/4 &nbsp; +${bonuses[type]} at 4 pieces</div><div>Missing ${missingArmor(next, type)}</div>`
      )
    }
  }
  const keep = !fromStash && !itemBox.get({ ...item, kept: true })
  return `<section class="swap">
    <div class="swap-pair">${portrait(old, 'Equipped', item.type, warning)}${arrow}${portrait(item, fromStash ? 'Selected' : 'New', item.type, warning)}</div>
    <div class="swap-stats">${rows || 'No stat changes'}</div>
    ${notes.length ? '<div class="swap-notes">' + notes.join('') + '</div>' : ''}
    ${warning}
    <div class="swap-choices">
      <button class="${warning ? 'sub swap-risk' : 'primary'}" data-do="equip">${loss ? 'Equip anyway' : 'Equip'}</button>
      ${keep ? '<button class="sub" data-do="keep">Stash</button>' : ''}
      ${
        item.unique
          ? ''
          : `<button class="sub reforge" data-do="reroll" ${game.scraps < 2 ? 'disabled' : ''}>
        <span>Reforge${item.enchantment ? '<small>Removes enchant</small>' : ''}</span>
        <span class="cost">${icon('scrap', 18)} 2<span class="sr-only"> scrap</span></span></button>`
      }
      <button class="sub discard" data-do="drop">
        <svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true" shape-rendering="crispEdges">
          <path d="M6 1h4v1H6zM2 3h12v2H2zM3 6h2v7h6V6h2v8h-1v1H4v-1H3zM6 6h1v6H6zM9 6h1v6H9z"/>
        </svg>Discard
      </button>
    </div></section>`
}
