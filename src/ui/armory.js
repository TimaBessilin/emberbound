// Select by identity rather than by the legacy icon field in saved items.
// A slot without a roll uses the middle, ordinary tier for its silhouette.
import { ARMOR_SLOTS, CLASS_ARMOR_TYPE, ItemType, TIER_ORDER, UNIQUE_ITEMS } from '../items/itemData.js'
import { drawIcon } from './art/icons.js'
import { pixelRuns, glyph } from './glyphs.js'

const catalog = new Map()
const schools = Object.values(CLASS_ARMOR_TYPE)
const goods = ['scrap', 'essence', 'tokens', 'ember', 'stash']
const marks = ['might', 'vigor', 'haste', 'razor', 'reinforced', 'vital']
const high = (tier) => tier === 'A' || tier === 'S'
for (const [unique, { type, armorType }] of Object.entries(UNIQUE_ITEMS)) {
  catalog.set(unique, { type, armorType, unique, variant: 'B' })
}
for (const type of Object.keys(ItemType)) {
  for (const armorType of ARMOR_SLOTS.includes(type) ? schools : [null]) {
    for (const tier of TIER_ORDER) {
      catalog.set([armorType, type, tier].filter(Boolean).join('-'), {
        type,
        tier,
        armorType,
        variant: high(tier) ? 'B' : 'A',
      })
    }
  }
}
for (const type of [...goods, ...marks]) catalog.set(type, { type, group: 'loot', variant: 'A' })
for (const type of marks) catalog.set(type + '-relic', { type, group: 'loot', variant: 'B' })

export function appearance(source) {
  if (!source) return null
  if (typeof source === 'string' && catalog.has(source)) return source
  const { type, tier, armorType, unique } = typeof source === 'string' ? { type: source } : source
  if (typeof unique === 'string' && Object.hasOwn(UNIQUE_ITEMS, unique)) return unique
  if (marks.includes(type)) return high(tier) ? type + '-relic' : type
  if (goods.includes(type)) return type
  if (typeof type !== 'string' || !Object.hasOwn(ItemType, type)) return null
  const school = ARMOR_SLOTS.includes(type) ? (schools.includes(armorType) ? armorType : 'heavy') : null
  return [school, type, TIER_ORDER.includes(tier) ? tier : 'B'].filter(Boolean).join('-')
}

// Flatten overlapping paint strokes once, then share the same horizontal
// runs between SVG menu glyphs and the smith's canvas.
const atlas = new Map()
function sprite(key) {
  if (atlas.has(key)) return atlas.get(key)
  const item = catalog.get(key)
  const pixels = Array(24 * 24)
  drawIcon(
    {
      fillRect(x, y, w, h) {
        for (let r = y; r < y + h; r++) pixels.fill(this.fillStyle, 24 * r + x, 24 * r + x + w)
      },
    },
    item,
    item.variant
  )
  const inks = pixelRuns(pixels)
  atlas.set(key, inks)
  return inks
}

export function paintItem(c, key) {
  for (const [color, runs] of sprite(key)) {
    c.fillStyle = color
    for (const [x, y, w] of runs) c.fillRect(x + 6, y + 8, w, 1)
  }
}

export function itemIcon(key, size) {
  return glyph('item-' + key, size, () => sprite(key))
}
