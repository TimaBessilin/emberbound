import { inscribe } from './runes.js'
import { gameManager } from '../core/gameManager.js'
import { equipmentManager } from './equipmentManager.js'
import { blueprints } from '../core/blueprints.js'
import { ARMOR_SLOTS, CLASS_ARMOR_TYPE, ItemType, UNIQUE_ITEMS, generate, generateRandom, generateUnique } from './itemData.js'

export const autoForgeSettings = {
  discardWorse: true,
  discardEqual: false,
  discardTiers: new Set(),
}

export function shouldDiscard(item) {
  const equipped = equipmentManager.getSlot(item.type)
  // Value alone cannot price a new set, a named effect or an alternative
  // to an equipped signature. The box coalesces only comparable pieces.
  if (item.affix || item.favorite || item.unique || item.enchantment || equipped?.unique || equipped?.enchantment) return false
  if (item.armorType && item.armorType !== equipped?.armorType) return false
  if (autoForgeSettings.discardTiers.has(item.tier)) return true
  if (autoForgeSettings.discardWorse && equipped && item.value < equipped.value) return true
  if (autoForgeSettings.discardEqual && equipped && item.value === equipped.value) return true
  return false
}

export function forgeRandom() {
  return inscribe(generateRandom(gameManager.rollForgeTier()), true)
}

export function recipeCost(id, armor = 'any') {
  if (armor !== 'any') {
    return ARMOR_SLOTS.includes(id) && Object.values(CLASS_ARMOR_TYPE).includes(armor) ? 8 : Infinity
  }
  if (id === 'random') return 1
  if (Object.hasOwn(UNIQUE_ITEMS, id)) return 5
  return Object.hasOwn(ItemType, id) ? 4 : Infinity
}

export function canOrder(id, armor = 'any') {
  return Number.isFinite(recipeCost(id, armor)) && (!Object.hasOwn(UNIQUE_ITEMS, id) || blueprints.known(id))
}

// Preview and selection never consume scrap. Validate the entire order before
// spending, advancing the random sequence or crediting mastery.
export function forgeOrder(id, armor = 'any') {
  if (!canOrder(id, armor) || !gameManager.spendScrap(recipeCost(id, armor))) return null
  if (id === 'random') return forgeRandom()
  if (Object.hasOwn(UNIQUE_ITEMS, id)) {
    const item = inscribe(generateUnique(id, gameManager.rollForgeTier(blueprints.bonus(id))), true)
    blueprints.crafted(id)
    return item
  }
  const item = generate(id, gameManager.rollForgeTier())
  if (armor !== 'any') item.armorType = armor
  return inscribe(item, true)
}
