import { gameManager } from '../core/gameManager.js'
import { equipmentManager } from './equipmentManager.js'
import { generateRandom } from './itemData.js'

export const autoForgeSettings = {
  discardWorse: true,
  discardEqual: false,
  discardTiers: new Set(),
}

export function shouldDiscard(item) {
  const equipped = equipmentManager.getSlot(item.type)
  // Value alone cannot price a new set, a named effect or an alternative
  // to an equipped signature. The box coalesces only comparable pieces.
  if (item.unique || item.enchantment || equipped?.unique || equipped?.enchantment) return false
  if (item.armorType && item.armorType !== equipped?.armorType) return false
  if (autoForgeSettings.discardTiers.has(item.tier)) return true
  if (autoForgeSettings.discardWorse && equipped && item.value < equipped.value) return true
  if (autoForgeSettings.discardEqual && equipped && item.value === equipped.value) return true
  return false
}

export function forgeRandom() {
  return generateRandom(gameManager.rollForgeTier())
}
