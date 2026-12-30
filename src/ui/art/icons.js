import { drawBlades } from './blades.js'
import { drawTreasures } from './treasures.js'
import { drawVestments } from './vestments.js'
import { drawLoot } from './loot.js'

export function drawIcon(c, item, variant) {
  const draw =
    item.type === 'leftHand'
      ? drawBlades
      : item.armorType
        ? drawVestments
        : item.group === 'loot'
          ? drawLoot
          : drawTreasures
  draw(c, item, variant)
}
