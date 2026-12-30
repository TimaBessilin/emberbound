import { EventEmitter } from '../core/eventEmitter.js'
import { gameManager as game } from '../core/gameManager.js'
import { classManager as classes } from '../core/classManager.js'
import { equipmentManager as gear } from './equipmentManager.js'
import { itemBox } from './itemBox.js'
import { CLASS_ARMOR_TYPE, ItemType, TIER_ORDER } from './itemData.js'

export const prices = [
  null,
  { currency: 'scraps', sprite: 'scrap', label: 'Scrap', cost: 35 },
  { currency: 'tokens', sprite: 'tokens', label: 'Tokens', cost: 12 },
]
const slots = Object.keys(ItemType)

// Match the roll, not the stash row. Moving an item changes its kept flag,
// and starring a piece must not break an outfit that uses it.
function same(a, b) {
  return a === b || !!(a && b && a.type === b.type && a.tier === b.tier &&
    a.unique === b.unique && a.armorType === b.armorType && a.value === b.value &&
    a.enchantment?.id === b.enchantment?.id && a.affix?.id === b.affix?.id &&
    a.affix?.value === b.affix?.value)
}

// A roll can also exist as an identical AUTO drop. Prefer the worn item,
// then the copy deliberately kept when it was taken off.
function resolve(expected) {
  if (!expected) return null
  const worn = gear.getSlot(expected.type)
  if (same(worn, expected)) return worn
  const kept = itemBox.get({ ...expected, kept: true })
  if (same(kept, expected)) return kept
  return itemBox.getAll().find(item => same(item, expected)) ?? null
}

function readPreset(entry) {
  if (!entry?.outfit || !(entry.id === null || Object.hasOwn(CLASS_ARMOR_TYPE, entry.id))) return null
  const outfit = {}
  for (const slot of slots) {
    const item = entry.outfit[slot]
    if (item == null) continue
    if (item.type !== slot || !TIER_ORDER.includes(item.tier) || !Number.isSafeInteger(item.value)) return null
    outfit[slot] = { ...item }
  }
  return Object.keys(outfit).length ? { id: entry.id, outfit } : null
}

class Presets extends EventEmitter {
  constructor() {
    super()
    this.loadState()
  }

  loadState(data) {
    this.opened = prices.map((_, i) => i === 0 || data?.opened?.[i] === true)
    this.entries = this.opened.map((open, i) => open ? readPreset(data?.entries?.[i]) : null)
    // Old saves have no active index. Never overwrite a non-matching outfit.
    const active = data?.active === undefined
      ? this.entries.findIndex(entry => this.worn(entry)) : data.active
    this.active = Number.isInteger(active) && this.worn(this.entries[active]) ? active : null
    // Some early saves stored a reserved roll among AUTO candidates.
    // Keep it safe from the next stronger roll after loading.
    for (const item of this.reserved()) {
      if (!item.kept && itemBox.remove(item)) itemBox.keep(item)
    }
  }

  getSerializableState() {
    return { opened: this.opened, entries: this.entries, active: this.active }
  }

  unlock(i) {
    if (this.opened[i] !== false || !prices[i]) return false
    const { currency, cost } = prices[i]
    if (game[currency] < cost) return false
    if (currency === 'scraps') {
      if (!game.spendScrap(cost)) return false
    } else game.spendTokens(cost)
    this.opened[i] = true
    this.emit('changed')
    return true
  }

  save(i, replace = false) {
    if (!this.opened[i] || Boolean(this.entries[i]) !== replace) return false
    const entry = readPreset({ id: classes.selectedClass, outfit: gear.getSerializableState().slots })
    if (!entry) return false
    this.entries[i] = entry
    this.active = i
    this.emit('changed')
    return true
  }

  // Called after a player decision, never while an outfit is being swapped.
  syncActive() {
    if (this.active !== null && !this.worn(this.entries[this.active])) this.save(this.active, true)
  }

  clear(i) {
    if (!this.entries[i]) return false
    this.entries[i] = null
    if (this.active === i) this.active = null
    this.emit('changed')
    return true
  }

  using(item) {
    if (!item) return []
    const linked = this.entries.flatMap((entry, i) => same(entry?.outfit[item.type], item) ? [i + 1] : [])
    if (linked.length && itemBox.get(item) === item && resolve(item) !== item) return []
    return linked
  }

  reserved() {
    const reserved = new Set()
    for (const entry of this.entries) {
      if (!entry) continue
      for (const expected of Object.values(entry.outfit)) {
        const item = resolve(expected)
        if (item && item !== gear.getSlot(item.type)) reserved.add(item)
      }
    }
    return reserved
  }

  spares() {
    const reserved = this.reserved()
    return itemBox.getAll().filter(item => !reserved.has(item))
  }

  enchanted(before, after) {
    const linked = this.using(before)
    for (const n of linked) this.entries[n - 1].outfit[before.type] = { ...after }
    if (linked.length) this.emit('changed')
  }

  worn(entry) {
    return entry && entry.id === classes.selectedClass &&
      slots.every(slot => same(entry.outfit[slot] ?? null, gear.getSlot(slot)))
  }

  // Never equip serialized data directly. A partial preset leaves any newly
  // filled slots alone. A missing saved piece blocks the entire transaction.
  preview(entry) {
    const pieces = {}
    const missing = []
    for (const slot of slots) {
      const expected = entry.outfit[slot]
      const worn = gear.getSlot(slot)
      if (!expected || same(worn, expected)) pieces[slot] = worn
      else {
        pieces[slot] = resolve(expected)
        if (!pieces[slot]) missing.push(slot)
      }
    }
    const stats = new gear.constructor()
    stats.setClassManager({ selectedClass: entry.id })
    stats.loadState({ slots: pieces })
    return { pieces, missing, stats, ready: !missing.length && (!entry.id || stats.canUseClass(entry.id)) }
  }

  equip(i) {
    const entry = this.entries[i]
    if (!entry || (this.active === i && this.worn(entry))) return false
    const { pieces, ready } = this.preview(entry)
    if (!ready) return false
    const changes = slots.filter(slot => pieces[slot] !== gear.getSlot(slot))
    for (const slot of changes) {
      itemBox.remove(pieces[slot])
      const previous = gear.getSlot(slot)
      if (previous) itemBox.keep(previous)
    }
    // Swap all slots before checking class eligibility. Equipping one by one
    // would drop the current class mid-swap and reset its active abilities.
    gear.loadState({ slots: pieces })
    classes.selectClass(entry.id)
    this.active = i
    if (!this.worn(entry)) this.entries[i] = readPreset({ id: entry.id, outfit: pieces })
    this.emit('changed')
    game.fireEquipChanged()
    return true
  }
}

export const presets = new Presets()
