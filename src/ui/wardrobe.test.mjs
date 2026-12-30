import { test, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import { equipmentManager as gear } from '../items/equipmentManager.js'
import { applyEnchantment } from '../items/enchantmentData.js'
import { generate, TIER_ORDER } from '../items/itemData.js'
import { gearView, slotView } from './wardrobe.js'

afterEach(() => gear.clearAll())

test('empty equipment slots have no sockets, worn items at every tier have one', () => {
  assert.doesNotMatch(gearView(), /ward-enchant|ward-tier|ward-value/)
  for (const tier of TIER_ORDER) {
    gear.equip(generate('helmet', tier))
    const html = gearView()
    assert.match(html, new RegExp('ward-tier"><b>' + tier + '</b>'))
    assert.equal(html.match(/ward-enchant open/g)?.length, 1)
    assert.match(html, /Empty enchantment slot/)
  }
})

test('replacing the enchant changes the seal and uses the final stat exactly once', () => {
  const blade = { ...generate('leftHand', 'A'), baseValue: 34, value: 34 }
  gear.equip(applyEnchantment(blade, 'razor'))
  assert.match(gearView(), /ward-enchant razor/)
  assert.match(gearView(), /\+39<\/b> ATK/)
  assert.match(slotView('leftHand'), /15% included/)
  gear.equip(applyEnchantment(gear.getSlot('leftHand'), 'reinforced'))
  const html = gearView()
  assert.doesNotMatch(html, /ward-enchant (open|razor)/)
  assert.match(html, /ward-enchant reinforced/)
  assert.match(html, /\+41<\/b> ATK/)
  assert.equal(gear.attackBonus, 41)
})

test('Vital is separate from the ring roll', () => {
  const ring = { ...generate('ring', 'C'), baseValue: 4, value: 4 }
  gear.equip(applyEnchantment(ring, 'vital'))
  const html = gearView()
  assert.match(html, /ward-enchant vital/)
  assert.match(html, /Vital \+5 HP\/s/)
  assert.match(html, /\+4<\/b> HP\/s/)
  assert.equal(gear.hpRegenBonus, 9)
})

test('Enchant shares the item actions and respects forge level and scrap', async () => {
  const { gameManager: game } = await import('../core/gameManager.js')
  const { itemBox } = await import('../items/itemBox.js')
  const { forgeLevel, scraps } = game
  try {
    assert.doesNotMatch(slotView('helmet'), /data-do="enchant"/)
    gear.equip(generate('helmet', 'C'))
    itemBox.keep(generate('helmet', 'A'))
    game.forgeLevel = 9
    game.scraps = 10
    assert.match(slotView('helmet'), /data-do="enchant" disabled/)
    game.forgeLevel = 10
    game.scraps = 9
    assert.match(slotView('helmet'), /data-do="enchant" disabled/)
    game.scraps = 10
    const html = slotView('helmet')
    assert.deepEqual([...html.matchAll(/data-do="([^"]+)"/g)].map(m => m[1]), ['alternatives', 'order:helmet', 'enchant'])
    assert.doesNotMatch(html, /data-do="enchant" disabled/)
    gear.equip(applyEnchantment(gear.getSlot('helmet'), 'vital'))
    assert.match(slotView('helmet'), /Reroll/)
  } finally {
    Object.assign(game, { forgeLevel, scraps })
    itemBox.clearAll()
  }
})
