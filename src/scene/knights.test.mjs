import { test } from 'node:test'
import assert from 'node:assert/strict'
import { knightFor, renderPose, bust } from './knights/roster.js'
import { combatPose, rest, swing } from './knights/timing.js'
import { W, H, durations } from './knights/pixels.js'
import { CLASS_ARMOR_TYPE, TIER_ORDER, UNIQUE_ITEMS, ItemType } from '../items/itemData.js'

const heroes = [null, 'rogue', 'warrior', 'deathknight']
const weapons = Object.keys(UNIQUE_ITEMS).filter((id) => UNIQUE_ITEMS[id].type === 'leftHand')
const kit = (id) =>
  Object.fromEntries(
    Object.keys(ItemType).map((slot) => [slot, { tier: 'B', armorType: CLASS_ARMOR_TYPE[id] || 'heavy' }])
  )

test('one roster covers starter, classes, fallback and helmet portraits', () => {
  assert.deepEqual(heroes.map(knightFor), ['cinder', 'kestrel', 'bastion', 'vesper'])
  assert.equal(knightFor('knight'), knightFor(null))
  assert.equal(knightFor('unknown'), knightFor(null))
  assert.equal(new Set(heroes.map((id) => bust(id))).size, 4)
  for (const id of heroes) assert.notEqual(bust(id), bust(id, { unique: 'crown', tier: 'A' }))
})
test('all eight slots have visible changes, including each normal tier', () => {
  for (const id of heroes) {
    const gear = kit(id)
    for (const slot of Object.keys(gear)) {
      const variations = TIER_ORDER.map((tier) =>
        renderPose(id, { ...gear, [slot]: { ...gear[slot], tier } }).join()
      )
      variations.push(renderPose(id, { ...gear, [slot]: null }).join())
      assert.equal(new Set(variations).size, 6, id + ' ' + slot)
    }
    const choices = weapons.map((unique) =>
      renderPose(id, { ...gear, leftHand: { tier: 'B', unique } }).join()
    )
    assert.equal(new Set(choices).size, weapons.length)
    for (const unique of ['thornmail', 'crown']) {
      const slot = UNIQUE_ITEMS[unique].type
      assert.notDeepEqual(
        renderPose(id, gear),
        renderPose(id, { ...gear, [slot]: { ...gear[slot], unique } })
      )
    }
  }
})
test('all 34 frames fit the sheet with every signature weapon, enchantments and either offhand', () => {
  for (const id of heroes) {
    const gear = kit(id)
    gear.helmet.unique = 'crown'
    gear.bodyArmor.unique = 'thornmail'
    for (const unique of [null, 'sword', ...weapons]) {
      for (const loaded of [true, false]) {
        const outfit = loaded ? gear : {}
        const leftHand = unique
          ? { unique, tier: 'S', ...(loaded ? { enchantment: { id: 'vital', color: '#ff4488' } } : {}) }
          : null
        for (const [clip, times] of Object.entries(durations)) {
          for (let i = 0; i < times.length; i++) {
            const bounds = []
            const pose = renderPose(id, { ...outfit, leftHand }, clip, i, bounds)
            assert.equal(bounds.length, 0, [id, unique, clip, i, bounds[0]].join(' '))
            assert.equal(pose.length, W * H)
            assert.equal(pose.includes(undefined), false)
          }
        }
      }
    }
  }
})
test('only an attack event reaches contact, including at high speed', () => {
  for (const [clip, contact] of [
    ['slash', 4],
    ['heavy', 6],
  ]) {
    for (const interval of [110, 300, 800, 1500]) {
      const before = combatPose({ now: 4000, until: 0.01, interval, next: clip })
      assert.equal(before.frame, contact - 1)
      const last = { clip, start: 4000, interval }
      assert.equal(combatPose({ now: 4000, last, interval }).frame, contact)
      assert.equal(combatPose({ now: 4020, last, interval }).clip, clip)
      assert.deepEqual(combatPose({ now: 4020, last, interval, reduced: true }), rest())
      assert.equal(combatPose({ now: 6000, last, interval }).clip, 'idle')
    }
  }
  assert.equal(combatPose({ now: 3500, hurt: { start: 3420 } }).clip, 'hurt')
  assert.equal(combatPose({ now: 3500, until: -20 }).clip, 'idle')
  assert.equal(swing('maul', 1, true), 'heavy')
  assert.equal(swing('daggers', 3, false), 'slash')
  assert.equal(swing('daggers', 3, true), 'heavy')
  assert.equal(swing('emberblade', 3, false), 'heavy')
})
