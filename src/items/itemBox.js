import { EventEmitter } from '../core/eventEmitter.js'
import { ItemType, TIER_ORDER } from './itemData.js'

// Two helmets can finish different sets. Keep the best roll in each build,
// including separate slots for a signature piece and an enchanted alternative.
function keyFor(item) {
  return [
    item.type,
    item.armorType,
    item.unique,
    item.enchantment?.id,
    item.affix?.id,
    item.affix?.value,
    item.kept ? [item.tier, item.value, item.name].join('/') : 'auto',
  ].join(':')
}

class ItemBox extends EventEmitter {
  constructor() {
    super()
    this._slots = new Map()
  }

  // Only AUTO consolidates different rolls. A dismissed comparison is a
  // deliberate keep, even if a stronger item of the same type exists.
  keep(item) {
    return this.add({ ...item, kept: true })
  }

  add(item) {
    const key = keyFor(item)
    const previous = this._slots.get(key)
    if (previous && previous.value >= item.value) {
      if (item.favorite && !previous.favorite) {
        previous.favorite = true
        this.emit('changed')
      }
      return false
    }
    if (previous?.favorite) this.keep(previous)
    this._slots.set(key, item)
    this.emit('changed')
    return true
  }

  get(typeOrItem) {
    if (typeof typeOrItem === 'string')
      return this.getAll().find((item) => item.type === typeOrItem) ?? null
    return this._slots.get(keyFor(typeOrItem)) ?? null
  }

  remove(typeOrItem) {
    const item = this.get(typeOrItem)
    // A stronger piece may have been added by AUTO during a comparison.
    if (!item || (typeof typeOrItem !== 'string' && typeOrItem !== item)) return false
    this._slots.delete(keyFor(item))
    this.emit('changed')
    return true
  }

  getAll() {
    return [...this._slots.values()]
  }

  clearAll() {
    if (!this._slots.size) return
    this._slots.clear()
    this.emit('changed')
  }

  getSerializableState() {
    return this.getAll()
  }

  loadState(data) {
    if (!Array.isArray(data)) return
    this.clearAll()
    for (const item of data) {
      if (
        Object.hasOwn(ItemType, item?.type) &&
        TIER_ORDER.includes(item.tier) &&
        Number.isFinite(item.value)
      )
        this.add(item)
    }
  }
}

export const itemBox = new ItemBox()
