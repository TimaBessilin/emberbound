import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ItemType, ARMOR_SLOTS, UNIQUE_ITEMS, TIER_ORDER, CLASS_ARMOR_TYPE } from '../items/itemData.js'
import { drawIcon } from './art/icons.js'
import { appearance, paintItem } from './armory.js'
import { icon } from './pixels.js'
import { pattern } from '../scene/forge/forging.js'

function grid(draw, left = 0, top = 0) {
  const pixels = Array(24 * 24).fill('')
  draw({
    fillRect(x, y, w, h) {
      x -= left
      y -= top
      assert.ok(x >= 0 && x + w <= 24 && y >= 0 && y + h <= 24)
      for (let i = 0; i < h; i++) pixels.fill(this.fillStyle, (y + i) * 24 + x, (y + i) * 24 + x + w)
    },
  })
  assert.ok(pixels.filter(Boolean).length > 30)
  return pixels
}
function check(item, variant) {
  const key = pattern(item)
  const expected = grid((c) => drawIcon(c, item, variant))
  const actual = grid((c) => paintItem(c, key), 6, 8)
  assert.deepEqual(actual, expected, key)
  assert.equal(icon(item), icon(key))
  return actual.join('/')
}

test('all equipment follows the same school, tier and recipe on the anvil and in the menus', () => {
  const distinct = new Set()
  for (const type of Object.keys(ItemType)) {
    const schools = ARMOR_SLOTS.includes(type) ? Object.values(CLASS_ARMOR_TYPE) : [null]
    for (const armorType of schools)
      for (const tier of TIER_ORDER) {
        const item = { type, tier, armorType, icon: type }
        const mark = check(item, ['D', 'C', 'B'].includes(tier) ? 'A' : 'B')
        distinct.add(mark)
      }
  }
  for (const [unique, recipe] of Object.entries(UNIQUE_ITEMS)) {
    for (const tier of TIER_ORDER) {
      const item = { unique, type: recipe.type, armorType: recipe.armorType, tier }
      assert.equal(appearance(item), unique)
      distinct.add(check(item, 'B'))
    }
  }
  assert.equal(distinct.size, 88)
})
test('supplies keep one identity and runes and enchantments follow the item tier', () => {
  for (const type of ['scrap', 'essence', 'tokens', 'ember', 'stash']) {
    check({ type, group: 'loot' }, 'A')
  }
  for (const type of ['might', 'vigor', 'haste', 'razor', 'reinforced', 'vital']) {
    check({ type, group: 'loot', tier: 'B' }, 'A')
    check({ type, group: 'loot', tier: 'S' }, 'B')
  }
})
test('legacy rolls remain usable without an icon migration', () => {
  assert.equal(icon('helmet'), icon({ type: 'helmet', tier: 'B', armorType: 'heavy' }))
  assert.equal(icon({ type: 'coat', tier: 'A', armorType: 'unknown' }), icon('heavy-coat-A'))
  assert.equal(icon({ type: 'leftHand', unique: 'unknown', tier: 'C' }), icon('leftHand-C'))
  assert.equal(icon({ type: 'unknown' }), icon('anvil'))
  assert.equal(icon('__proto__'), icon('anvil'))
})
