import { prng } from '../core/prng.js'
import { rekindle } from '../core/reforgeJourney.js'

const runes = {
  might: { name: 'Might', unit: 'attack', step: 2 },
  vigor: { name: 'Vigor', unit: 'HP', step: 6 },
  haste: { name: 'Haste', unit: 'ms delay', step: 10 },
}

export function runeLabel(item) {
  const rune = runes[item?.affix?.id]
  return rune
    ? rune.name + ' ' + (item.affix.id === 'haste' ? '−' : '+') + item.affix.value + ' ' + rune.unit
    : ''
}

// A rune belongs to the roll, independent of any subsequent enchantment.
export function inscribe(item, crafted = false) {
  if (item.tier !== 'A' && item.tier !== 'S') return item
  const chosen = crafted && rekindle.takeRune()
  if (!chosen && prng() >= 0.12 + rekindle.affixBonus) return item
  const id = chosen || Object.keys(runes)[Math.floor(prng() * 3)]
  const magnitude = (item.tier === 'S' ? 3 : 1) + Math.floor(prng() * 3)
  return { ...item, ...(chosen ? { kept: true } : {}), affix: { id, value: magnitude * runes[id].step } }
}
