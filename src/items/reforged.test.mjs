import { beforeEach, test } from 'node:test'
import assert from 'node:assert/strict'
import { itemBox as box } from './itemBox.js'
import { generate, generateUnique } from './itemData.js'
import { shouldDiscard, autoForgeSettings } from './forgeService.js'
import { stash } from '../ui/stash.js'
import { classManager as classes } from '../core/classManager.js'
import { equipmentManager as gear } from './equipmentManager.js'
import { compareView } from '../ui/compare.js'

beforeEach(() => {
  box.clearAll()
  stash.reset()
  autoForgeSettings.discardTiers.clear()
})

test('AUTO retains the favorite roll when it finds a stronger ordinary piece', () => {
  const first = { ...generate('ring', 'S'), value: 17, favorite: true }
  box.add(first)
  box.add({ ...first, value: 18, favorite: false })
  box.loadState(structuredClone(box.getSerializableState()))
  const items = box.getAll()
  assert.equal(items.length, 2)
  assert.equal(items.find((i) => i.favorite).value, 17)
  assert.equal(items.find((i) => !i.favorite).value, 18)
})

test('filters and bulk discard protect favorite, enchanted, inscribed and signature items', () => {
  const ring = generate('ring', 'S')
  autoForgeSettings.discardTiers.add('S')
  const protectedItems = [
    { ...ring, favorite: true, value: 1 },
    { ...ring, enchantment: { id: 'regen' } },
    { ...ring, affix: { id: 'vigor', value: 18 } },
    generateUnique('hammer', 'S'),
  ]
  for (const item of protectedItems) {
    assert.equal(shouldDiscard(item), false)
    box.keep(item)
  }
  box.keep({ ...ring, value: 2 })
  const review = box.getAll()
  const act = (key) => stash.act(key, review, 0)
  act('grid')
  act('filter-type')
  act('set-boots')
  assert.match(stash.view(review, 0), /bag:card" disabled/)
  act('card')
  assert.equal(stash.grid, true)
  act('clear')
  act('select')
  review.forEach((_, i) => act('item-' + i))
  act('destroy')
  assert.equal(box.getAll().length, 5)
  act('check')
  act('destroy')
  assert.equal(review.length, 4)
  assert.deepEqual(review, box.getAll())
  assert.equal(
    review.every((i) => !shouldDiscard(i)),
    true
  )
})

test('a new AUTO roll never inherits the previous selection for bulk discard', () => {
  const ring = generate('ring', 'A')
  box.add(ring)
  const review = box.getAll()
  for (const key of ['grid', 'select', 'item-0', 'check']) stash.act(key, review, 0)
  const next = { ...ring, value: ring.value + 1 }
  box.add(next)
  stash.act('destroy', review, 0)
  assert.deepEqual(box.getAll(), [next])
})

test('a preview warns about losing the active pair without actually switching classes', () => {
  gear.setClassManager(classes)
  for (const type of ['helmet', 'coat']) gear.equip({ ...generate(type, 'A'), armorType: 'heavy' })
  classes.selectClass('warrior')
  const html = compareView({ ...generate('helmet', 'S'), armorType: 'light' }, true)
  assert.match(html, /Lose heavy 2-piece bonus/)
  assert.match(html, /Lose Warrior/)
  assert.match(html, /Equip anyway/)
  assert.equal(classes.selectedClass, 'warrior')
  assert.equal(gear.countArmorType('heavy'), 2)
})
