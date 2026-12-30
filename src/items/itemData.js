import { prng } from '../core/prng.js'
import { BALANCE } from '../core/balance.js'

export const ItemTier = { D: 'D', C: 'C', B: 'B', A: 'A', S: 'S' }

export const ItemType = {
  leftHand: 'leftHand',
  rightHand: 'rightHand',
  helmet: 'helmet',
  bodyArmor: 'bodyArmor',
  boots: 'boots',
  coat: 'coat',
  bag: 'bag',
  ring: 'ring',
}

// Icon keys refer to the same pixel atlas as the workshop and inventory.
export const itemIcons = ItemType

export function getIcon(type) {
  return itemIcons[type] ?? 'anvil'
}

export const ARMOR_SLOTS = ['helmet', 'bodyArmor', 'boots', 'coat']

export const CLASS_ARMOR_TYPE = {
  warrior: 'heavy',
  rogue: 'light',
  deathknight: 'death',
}

const ARMOR_TYPES = ['heavy', 'light', 'death']

// weapon, armor, or travel — derived, never stored
export function getItemGroup(type) {
  switch (type) {
    case 'leftHand':
      return 'weapon'
    case 'rightHand':
    case 'helmet':
    case 'bodyArmor':
    case 'boots':
    case 'coat':
      return 'armor'
    case 'bag':
    case 'ring':
      return 'travel'
  }
}

export const STAT_RANGES = {
  weapon: { D: [6, 12], C: [11, 20], B: [18, 32], A: [28, 50], S: [45, 80] },
  armor: { D: [3, 8], C: [6, 13], B: [11, 20], A: [18, 30], S: [28, 48] },
  bag: { D: [3, 7], C: [5, 10], B: [8, 15], A: [13, 22], S: [20, 35] },
  ring: { D: [1, 3], C: [2, 5], B: [4, 8], A: [7, 13], S: [12, 20] },
}

const ITEM_NAMES = {
  leftHand: { D: 'Rusty Sword', C: 'Short Sword', B: 'Longsword', A: 'War Blade', S: 'Soul Edge' },
  rightHand: {
    D: 'Cracked Shield',
    C: 'Buckler',
    B: 'Heater Shield',
    A: 'Tower Shield',
    S: 'Aegis',
  },
  helmet: { D: 'Iron Cap', C: 'Chain Coif', B: 'Steel Helm', A: 'War Crown', S: 'Titan Visor' },
  bodyArmor: {
    D: 'Padded Vest',
    C: 'Chain Mail',
    B: 'Plate Chest',
    A: 'Dragonscale',
    S: 'Celestial Mail',
  },
  boots: {
    D: 'Worn Boots',
    C: 'Leather Boots',
    B: 'Iron Greaves',
    A: 'Swift Sabatons',
    S: 'Phantom Steps',
  },
  coat: {
    D: 'Worn Coat',
    C: 'Traveler Coat',
    B: 'War Coat',
    A: 'Shadow Mantle',
    S: 'Storm Shroud',
  },
  bag: { D: 'Belt Pouch', C: 'Satchel', B: 'Pack', A: 'Void Sack', S: 'Infinity Bag' },
  ring: {
    D: 'Copper Ring',
    C: 'Silver Band',
    B: 'Mending Ring',
    A: 'Vitality Band',
    S: 'Lifestone',
  },
}

export function getTierForWave(wave) {
  if (wave < 20) return ItemTier.D
  if (wave < 40) return ItemTier.C
  if (wave < 80) return ItemTier.B
  if (wave < 140) return ItemTier.A
  return ItemTier.S
}

export const TIER_ORDER = ['D', 'C', 'B', 'A', 'S']

// raw (unnormalized) forge weight per tier at a given forgeLevel, in TIER_ORDER order
export function forgeTierWeights(forgeLevel) {
  return TIER_ORDER.map((t) => {
    const { base, growth, min } = BALANCE.FORGE_TIER_WEIGHTS[t]
    if (forgeLevel < min) return 0
    return base * Math.pow(growth, forgeLevel)
  })
}

export function rollTierForForgeLevel(forgeLevel, { excludeD = false } = {}) {
  const tiers = excludeD ? TIER_ORDER.slice(1) : TIER_ORDER
  const weights = excludeD ? forgeTierWeights(forgeLevel).slice(1) : forgeTierWeights(forgeLevel)
  const total = weights.reduce((a, b) => a + b, 0)
  let r = prng() * total
  for (let i = 0; i < tiers.length; i++) {
    if (r < weights[i]) return tiers[i]
    r -= weights[i]
  }
  return tiers[tiers.length - 1]
}

function randInt(min, max) {
  return Math.floor(prng() * (max - min + 1)) + min
}

function getStatKey(type) {
  const group = getItemGroup(type)
  if (group === 'weapon' || group === 'armor') return group
  return type // 'bag' | 'ring'
}

export function generate(type, tier) {
  const statKey = getStatKey(type)
  const [min, max] = STAT_RANGES[statKey][tier]
  const value = randInt(min, max)
  const armorType = ARMOR_SLOTS.includes(type)
    ? ARMOR_TYPES[Math.floor(prng() * ARMOR_TYPES.length)]
    : null
  return {
    type,
    tier,
    name: ITEM_NAMES[type][tier],
    statKey,
    value,
    baseValue: value,
    icon: getIcon(type),
    armorType,
  }
}

export function generateRandom(tier) {
  const types = Object.values(ItemType)
  const type = types[Math.floor(prng() * types.length)]
  return generate(type, tier)
}

// Once the forge rolls its tier, a signature has a predictable stat and effect.
export const UNIQUE_ITEMS = {
  emberblade: {
    type: 'leftHand',
    name: 'Emberblade',
    values: [10, 17, 27, 43, 68],
    description: 'Burns for 25% extra damage after each hit.',
  },
  thornmail: {
    type: 'bodyArmor',
    armorType: 'heavy',
    name: 'Thornmail',
    values: [8, 13, 20, 30, 48],
    description: 'Returns 60% of incoming attack damage when hurt.',
  },
  daggers: {
    type: 'leftHand',
    name: 'Twin Daggers',
    values: [10, 17, 27, 43, 68],
    description: 'Every third strike deals double damage.',
  },
  crown: {
    type: 'helmet',
    armorType: 'death',
    name: 'Hollow Crown',
    values: [7, 11, 17, 26, 41],
    description: 'Lose 20% max HP for a 30% chance to double a normal hit.',
  },
  bloodaxe: {
    type: 'leftHand', name: 'Blood Axe', values: [10, 17, 28, 45, 72],
    description: 'Heal for 7% of damage dealt.',
  },
  spear: {
    type: 'leftHand', name: 'Dawnspear', values: [9, 16, 26, 42, 67],
    description: 'Deal 60% more damage above half enemy HP.',
  },
  maul: {
    type: 'leftHand', name: 'Stonebreaker', values: [12, 20, 32, 50, 80],
    description: 'Every second hit doubles. +100 ms hit delay.',
  },
  hammer: {
    type: 'leftHand',
    name: 'Frost Hammer',
    values: [11, 19, 30, 47, 75],
    description: 'Enemy attack delay +40% (+10% on bosses). Your swing takes 25 ms longer.',
  },
}

export function generateUnique(id, tier = 'D') {
  const recipe = UNIQUE_ITEMS[id]
  const value = recipe?.values?.[TIER_ORDER.indexOf(tier)]
  if (!value) throw new RangeError('Unknown signature recipe or tier')
  return {
    unique: id,
    type: recipe.type,
    name: recipe.name,
    tier,
    statKey: getStatKey(recipe.type),
    value,
    baseValue: value,
    armorType: recipe.armorType ?? null,
    icon: id,
    description: recipe.description,
  }
}
