import { beforeEach, test } from 'node:test'
import assert from 'node:assert/strict'
import { classManager as classes } from '../core/classManager.js'
import { gameManager as game } from '../core/gameManager.js'
import { skillTreeManager as skills } from '../core/skillTreeManager.js'
import { saveManager } from '../core/saveManager.js'
import { rekindle } from '../core/reforgeJourney.js'
import { applyEnchantment } from './enchantmentData.js'
import { equipmentManager as gear } from './equipmentManager.js'
import { itemBox as box } from './itemBox.js'
import { generate, generateUnique } from './itemData.js'
import { presets } from './presets.js'
import { stash } from '../ui/stash.js'

beforeEach(() => {
  gear.setClassManager(classes)
  gear.clearAll()
  box.clearAll()
  presets.loadState()
  stash.reset()
  Object.assign(game, { scraps: 35, tokens: 12 })
})

function wear(item) {
  const old = gear.equip(item)
  if (old) box.keep(old)
}

function suit(id, armorType, weapon) {
  wear(generateUnique(weapon, 'A'))
  for (const type of ['helmet', 'boots']) wear({ ...generate(type, 'A'), armorType })
  classes.selectClass(id)
}

test('free first stand, independently priced unlocks and no repeat charges', () => {
  assert.deepEqual(presets.opened, [true, false, false])
  assert.equal(presets.save(0), false)
  wear(generate('helmet', 'D'))
  assert.equal(presets.save(1), false)
  assert.equal(presets.save(0), true)
  game.scraps--
  game.tokens--
  assert.equal(presets.unlock(1), false)
  assert.equal(presets.unlock(2), false)
  assert.deepEqual([game.scraps, game.tokens], [34, 11])
  game.tokens++
  assert.equal(presets.unlock(2), true)
  assert.equal(presets.unlock(2), false)
  assert.deepEqual([game.scraps, game.tokens], [34, 0])
  game.scraps++
  assert.equal(presets.unlock(1), true)
  assert.equal(game.scraps, 0)
  assert.equal(presets.save(1), true)
  assert.equal(presets.clear(1), true)
  game.scraps = 35
  assert.equal(presets.unlock(1), false)
  assert.equal(game.scraps, 35)
  assert.equal(presets.save(1), true)
})

test('swap real gear and class together without duplicating shared items or resetting learned skills', () => {
  presets.unlock(1)
  const ring = generate('ring', 'S')
  wear(ring)
  suit('warrior', 'heavy', 'hammer')
  presets.save(0)
  suit('rogue', 'light', 'daggers')
  assert.equal(presets.save(0), false)
  presets.save(1)
  skills.loadState({ levels: { warrior_base: 3, rogue_base: 2 } })
  for (let i = 0; i < 20; i++) {
    assert.equal(presets.equip(i % 2), true)
    assert.equal(classes.selectedClass, i % 2 ? 'rogue' : 'warrior')
    assert.equal(gear.getSlot('leftHand').unique, i % 2 ? 'daggers' : 'hammer')
    assert.equal(gear.getSlot('ring'), ring)
    assert.equal(box.getAll().length, 3)
    assert.equal(presets.equip(i % 2), false)
  }
  assert.equal(skills.getLevel('warrior_base'), 3)
  assert.equal(skills.getLevel('rogue_base'), 2)
})

test('unavailable rolls cannot be summoned from a snapshot or partially equipped', () => {
  suit('warrior', 'heavy', 'hammer')
  presets.save(0)
  suit('rogue', 'light', 'daggers')
  box.remove('boots')
  const before = structuredClone([gear.getSerializableState(), box.getAll()])
  assert.deepEqual(presets.preview(presets.entries[0]).missing, ['boots'])
  assert.equal(presets.equip(0), false)
  assert.deepEqual([gear.getSerializableState(), box.getAll()], before)
  assert.equal(classes.selectedClass, 'rogue')
  assert.equal(presets.save(0, true), true)
  assert.equal(presets.worn(presets.entries[0]), true)
})

test('a mixed partial preset keeps new slots and follows an enchant across all linked stands', () => {
  presets.unlock(1)
  const helm = generate('helmet', 'B')
  wear(helm)
  presets.save(0)
  presets.save(1)
  const upgraded = applyEnchantment(helm, 'reinforced')
  presets.enchanted(helm, upgraded)
  wear(generate('ring', 'D'))
  gear.equip(upgraded)
  assert.deepEqual(presets.using(upgraded), [1, 2])
  suit('warrior', 'heavy', 'hammer')
  assert.equal(presets.equip(0), true)
  assert.equal(classes.selectedClass, null)
  assert.equal(gear.getSlot('helmet').enchantment.id, 'reinforced')
  assert.equal(gear.getSlot('ring').tier, 'D')
})

test('bulk discard skips preset items until the last reference is removed', () => {
  wear(generate('helmet', 'C'))
  presets.save(0)
  presets.unlock(1)
  presets.save(1)
  presets.clear(0)
  wear(generate('helmet', 'A'))
  box.keep(generate('ring', 'C'))
  const review = box.getAll()
  assert.match(stash.view(review, 0, review[0]), /Preset 2/)
  for (const action of ['grid', 'select', 'item-0', 'item-1', 'check', 'destroy']) stash.act(action, review, 0)
  assert.equal(box.getAll().length, 1)
  assert.equal(box.get('helmet').tier, 'C')
  presets.clear(1)
  assert.deepEqual(presets.using(box.get('helmet')), [])
})

test('legacy saves, reload, rekindling and full reset preserve the right stand state', t => {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  let raw = JSON.stringify({ game: { wave: 1, maxWave: 1 }, state: {} })
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: { getItem: () => raw, setItem: (_, value) => { raw = value } },
  })
  t.after(() => {
    if (descriptor) Object.defineProperty(globalThis, 'localStorage', descriptor)
    else delete globalThis.localStorage
  })
  saveManager.load()
  assert.deepEqual(presets.opened, [true, false, false])
  wear(generate('ring', 'A'))
  presets.unlock(2)
  presets.save(2)
  saveManager.save()
  presets.loadState()
  saveManager.load()
  assert.deepEqual(presets.opened, [true, false, true])
  assert.equal(game.tokens, 0)
  assert.ok(presets.worn(presets.entries[2]))
  game.maxWave = 331
  assert.ok(rekindle.start({}))
  assert.ok(presets.worn(presets.entries[2]))
  saveManager.resetProgress()
  saveManager.load()
  assert.deepEqual(presets.opened, [true, false, false])
  assert.ok(presets.entries.every(entry => !entry))
})

test('the active slot follows gear and class changes, including loss of eligibility', () => {
  suit('warrior', 'heavy', 'hammer')
  presets.save(0)
  presets.unlock(1)
  presets.save(1)
  assert.equal(presets.active, 1)
  assert.equal(presets.equip(0), true)
  assert.equal(presets.active, 0)
  wear({ ...generate('helmet', 'C'), armorType: 'death' })
  presets.syncActive()
  assert.equal(presets.entries[0].id, null)
  assert.equal(presets.entries[1].id, 'warrior')
  assert.equal(presets.spares().length, 0)
  wear({ ...generate('boots', 'C'), armorType: 'death' })
  classes.selectClass('deathknight')
  presets.syncActive()
  assert.equal(presets.entries[0].id, 'deathknight')
  assert.equal(presets.equip(1), true)
  assert.equal(classes.selectedClass, 'warrior')
  assert.equal(presets.equip(0), true)
  assert.equal(classes.selectedClass, 'deathknight')
  assert.equal(presets.spares().length, 0)
  presets.clear(0)
  wear(generate('boots', 'S'))
  presets.syncActive()
  assert.equal(presets.active, null)
  assert.equal(presets.entries[0], null)
  assert.equal(presets.entries[1].id, 'warrior')
  assert.equal(presets.spares().length, 1)
})

test('only the last reference releases a shared enchanted item into Stash', () => {
  const ring = generate('ring', 'B')
  wear(ring)
  presets.save(0)
  presets.unlock(1)
  presets.save(1)
  const enhanced = applyEnchantment(ring, 'vital')
  presets.enchanted(ring, enhanced)
  gear.equip(enhanced)
  presets.syncActive()
  wear(generate('ring', 'A'))
  presets.syncActive()
  assert.deepEqual(presets.spares(), [])
  assert.equal(presets.reserved().size, 1)
  assert.equal(presets.preview(presets.entries[0]).pieces.ring.enchantment.id, 'vital')
  assert.equal(presets.entries[1].outfit.ring.tier, 'A')
  presets.clear(0)
  assert.equal(presets.spares().length, 1)
  assert.equal(presets.spares()[0].enchantment.id, 'vital')
  assert.equal(presets.active, 1)
})

test('old saves infer the active slot only for an exact match and keep AUTO from replacing saved rolls', () => {
  const ring = generate('ring', 'B')
  box.add(ring)
  const legacy = { entries: [{ id: null, outfit: { ring } }] }
  presets.loadState(legacy)
  assert.equal(presets.active, null)
  assert.equal(presets.spares().length, 0)
  box.add({ ...ring, value: ring.value + 10 })
  assert.equal(presets.spares().length, 1)
  assert.ok(presets.equip(0))
  assert.equal(gear.getSlot('ring').value, ring.value)
  presets.loadState(legacy)
  assert.equal(presets.active, 0)
  presets.loadState({ ...legacy, active: null })
  assert.equal(presets.active, null)
  wear(generate('boots', 'S'))
  presets.loadState(legacy)
  assert.equal(presets.active, null)
})

test('an identical extra roll stays free in Stash while the saved one is worn or reserved', () => {
  const ring = generate('ring', 'B')
  wear(ring)
  presets.save(0)
  const extra = { ...ring }
  box.add(extra)
  assert.deepEqual(presets.spares(), [extra])
  assert.deepEqual(presets.using(extra), [])
  wear(generate('ring', 'S'))
  assert.equal(presets.spares()[0], extra)
  assert.deepEqual(presets.using(extra), [])
  assert.equal(presets.preview(presets.entries[0]).pieces.ring.kept, true)
})

test('empty slots offer Save current only when there are no saved presets', async () => {
  const { presetAction, presetView } = await import('../ui/presets.js')
  wear(generate('ring', 'A'))
  presetAction('open')
  assert.match(presetView(), />Save current<\/button>/)
  presetAction('write')
  for (const i of [1, 2]) {
    presets.unlock(i)
    presetAction('number' + (i + 1))
    assert.match(presetView(), />Copy current &amp; switch<\/button>/)
  }
  presets.clear(0)
  assert.match(presetView(), />Save current<\/button>/)
})

test('active slot persists even when two presets look alike and browsing changes nothing', async () => {
  const { presetAction, presetView } = await import('../ui/presets.js')
  wear(generate('ring', 'A'))
  presets.save(0)
  presets.unlock(1)
  presets.save(1)
  presets.loadState(structuredClone(presets.getSerializableState()))
  assert.equal(presets.active, 1)
  presetAction('open')
  assert.match(presetView(), /preset:wear"[^>]*disabled>Active<\/button>/)
  assert.doesNotMatch(presetView(), /Auto-saving|✓ Active/)
  assert.match(presetView(), /preset:clear"[^>]*aria-label="Clear preset 2"[^>]*><svg[^]*?<\/svg><\/button>/)
  assert.doesNotMatch(presetView(), /preset:(write|manage)|Save current/)
  presetAction('number1')
  assert.match(presetView(), /class="kit-index">2<span class="worn" aria-hidden="true">✓<\/span><\/b>/)
  assert.doesNotMatch(presetView(), /<strong>Mixed<\/strong>\s*<small/)
  assert.match(presetView(), /<small>Tokens<\/small>/)
  assert.match(presetView(), /preset:wear"[^>]*>Equip<\/button>/)
  assert.equal(presets.active, 1)
  wear(generate('ring', 'B'))
  presets.syncActive()
  assert.equal(presets.entries[1].outfit.ring.tier, 'B')
  assert.equal(presets.entries[0].outfit.ring.tier, 'A')
  assert.match(presetView(), /reserve:ring/)
  assert.match(presetView(), /preset:wear/)
  assert.match(presetView(), /preset:clear"[^>]*aria-label="Clear preset 1"[^>]*><svg[^]*?<\/svg><\/button>/)
  assert.doesNotMatch(presetView(), /preset:(write|manage)|Save current/)
  presetAction('write')
  assert.equal(presets.active, 1)
  presetAction('wear')
  assert.equal(presets.active, 0)
  assert.match(presetView(), /class="kit-index">1<span class="worn"/)
  assert.match(presetView(), /preset:wear"[^>]*disabled>Active<\/button>/)
  assert.equal(gear.getSlot('ring').tier, 'A')
})
