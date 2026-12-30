import { afterEach, beforeEach, test } from 'node:test'
import assert from 'node:assert/strict'
import { classManager as classes } from '../core/classManager.js'
import { gameManager as game } from '../core/gameManager.js'
import { rekindle } from '../core/reforgeJourney.js'
import { equipmentManager as gear } from '../items/equipmentManager.js'
import { ARMOR_SLOTS, generate, generateUnique, UNIQUE_ITEMS } from '../items/itemData.js'
import { presets } from '../items/presets.js'
import { hero } from './hero.js'
import { enemy } from './enemy.js'
import { heroAutoAttack as attack } from './heroAutoAttack.js'
import { createBossMechanics } from './bossMechanics.js'
import { legacyForge, LEGACY_EFFECTS } from './legacy.js'

let clock, events
beforeEach((t) => {
  t.mock.timers.enable({ apis: ['Date', 'setInterval', 'setTimeout'], now: 1_800_000_000_000 })
  clock = 0
  t.mock.method(performance, 'now', () => clock)
  t.mock.method(Math, 'random', () => 0.99)
  events = []
  t.after(game.on('legacy', (event) => events.push(event)))
  rekindle.loadState({ count: 1, legacy: 'emberblade' })
  gear.setClassManager(classes)
  gear.clearAll()
  classes.resetRun()
  presets.loadState()
  classes.setEnemy(enemy)
  classes.setHero(hero)
  attack.setEnemy(enemy)
  enemy.hp = enemy.maxHp = 100000
  enemy.isBoss = false
  enemy.mechanics = null
  gear.equip(generateUnique('daggers'))
  hero.recalculateMaxHp()
  hero.restore()
})

afterEach(() => {
  enemy._stop()
  classes.resetRun()
})

function dress(...types) {
  types.forEach((armorType, i) => gear.equip({ ...generate(ARMOR_SLOTS[i], 'D'), armorType }))
}

function counter() {
  classes.receiveHit(1, hero.hp, hero.maxHp)
  classes.receiveHit(1, hero.hp, hero.maxHp)
  attack._tick()
}

function echo(attack = 100) {
  legacyForge.trigger('warrior', enemy, enemy.encounterId, attack, hero)
}

test('each unique weapon has one imprint, inactive with bare hands, itself or no rekindle', () => {
  const weapons = Object.keys(UNIQUE_ITEMS).filter(id => UNIQUE_ITEMS[id].type === 'leftHand')
  assert.deepEqual(Object.keys(LEGACY_EFFECTS).sort(), weapons.sort())
  gear.clearAll()
  echo()
  for (const id of weapons) {
    gear.equip(generateUnique(id))
    rekindle.legacy = id
    echo()
  }
  rekindle.legacy = 'daggers'
  gear.equip(generate('leftHand', 'S'))
  rekindle.count = 0
  echo()
  assert.equal(events.length, 0)
  rekindle.count = 1
  echo()
  assert.equal(events.length, 1)
  assert.equal(enemy.hp, enemy.maxHp - 90)
})

test('rage counter and post-dodge strike share the same cooldown through a preset swap', (t) => {
  dress('heavy', 'heavy', 'light', 'light')
  classes.selectClass('rogue')
  assert.ok(presets.save(0))
  classes.selectClass('warrior')
  attack._tick()
  assert.equal(events.length, 0)
  counter()
  assert.deepEqual(events, [{ id: 'emberblade', role: 'warrior', encounterId: enemy.encounterId }])
  const hp = enemy.hp
  t.mock.timers.tick(600)
  assert.equal(hp - enemy.hp, attack.damage)
  assert.ok(presets.equip(0))
  for (let i = 0; i < 5; i++) attack._tick()
  assert.equal(hero.takeDamage(500), 0)
  attack._tick()
  assert.equal(events.length, 1)
  clock = 6000
  for (let i = 0; i < 4; i++) attack._tick()
  assert.equal(hero.takeDamage(500), 0)
  assert.equal(events.length, 1)
  attack._tick()
  assert.equal(events[1].role, 'rogue')
  assert.equal(legacyForge.remainingMs, 6000)
})

test('a five-skeleton army triggers once per third volley and loses partial progress when dismissed', (t) => {
  dress('death', 'death')
  classes.selectClass('deathknight')
  classes.raiseArmy(3)
  for (let i = 1; i <= 8; i++) {
    clock += 2000
    t.mock.timers.tick(2000)
    assert.equal(events.length, Math.floor(i / 3))
  }
  assert.equal(events[1].role, 'deathknight')
  classes.clearSkeletons()
  classes.raiseArmy(3)
  clock += 2000
  t.mock.timers.tick(2000)
  assert.equal(events.length, 2)
})

test('the running timer ignores wall time, reload bounds the remaining duration and a new journey clears it', (t) => {
  echo()
  clock = 1800
  t.mock.timers.setTime(Date.now() + 3600000)
  const save = classes.getSerializableState()
  assert.equal(save.legacyMs, 4200)
  t.mock.timers.setTime(save.savedAt - 3600000)
  classes.loadState(save)
  assert.equal(legacyForge.remainingMs, 4200)
  t.mock.timers.setTime(save.savedAt + 2100)
  classes.loadState(save)
  assert.equal(legacyForge.remainingMs, 2100)
  classes.resetRun()
  assert.equal(legacyForge.remainingMs, 0)
})

test('two tempers stack additively on the echo only, and Blood Axe healing caps at full HP', () => {
  rekindle.legacy = 'bloodaxe'
  hero.maxHp = 100
  hero.hp = 50
  rekindle.tempers = ['power', 'power']
  echo()
  assert.equal(enemy.maxHp - enemy.hp, 75)
  assert.equal(hero.hp, 54)
  clock += 6000
  rekindle.tempers = ['power', 'heal']
  echo()
  assert.equal(enemy.maxHp - enemy.hp, 75 + 63)
  assert.equal(hero.hp, 61)
  clock += 6000
  rekindle.tempers = ['heal', 'heal']
  echo()
  assert.equal(hero.hp, 71)
  clock += 6000
  hero.hp = 99
  echo()
  assert.equal(hero.hp, 100)
})

test('Stonebreaker cracks two plates and Dawnspear disrupts breath, scaling down at half HP', () => {
  rekindle.legacy = 'maul'
  enemy.mechanics = createBossMechanics(15)
  echo()
  assert.equal(enemy.mechanics.preview.phase, '2/4 plates')
  clock += 6000
  rekindle.legacy = 'spear'
  enemy.hp = enemy.maxHp = 5000
  enemy.mechanics = createBossMechanics(30)
  assert.equal(enemy.mechanics.preview.phase, 'Inhaling')
  echo()
  assert.equal(enemy.hp, 4880)
  assert.equal(enemy.mechanics.preview.phase, 'Disrupted')
  clock += 6000
  enemy.hp = 2500
  echo()
  assert.equal(enemy.hp, 2440)
})

test('Frost Hammer delays just the current swing, respecting boss resistance and grounding Wyvern', () => {
  rekindle.legacy = 'hammer'
  enemy._startAttackLoop()
  clock = 1900
  echo()
  assert.equal(enemy._due, 2800)
  assert.equal(enemy.attackInterval, 2000)
  clock = 8000
  enemy.mechanics = createBossMechanics(20)
  enemy.isBoss = true
  enemy._startAttackLoop()
  clock += 1900
  echo()
  assert.equal(enemy._due, 10200)
  assert.equal(enemy.mechanics.preview.phase, 'Grounded')
})

test('a killing strike, second dagger or delayed burn never hits a replacement encounter', (t) => {
  t.mock.method(enemy, '_die', () => {
    enemy._stop()
    enemy.hp = enemy.maxHp
  })
  dress('heavy', 'heavy')
  classes.selectClass('warrior')
  enemy.hp = 1
  counter()
  assert.equal(events.length, 0)
  echo()
  enemy._die()
  t.mock.timers.tick(600)
  assert.equal(enemy.hp, enemy.maxHp)
  clock += 6000
  gear.equip(generate('leftHand', 'S'))
  rekindle.legacy = 'daggers'
  enemy.hp = 1
  echo()
  assert.equal(events.length, 2)
  assert.equal(enemy.hp, enemy.maxHp)
})

for (const id of Object.keys(LEGACY_EFFECTS)) {
  test(id + ' works with a different weapon on all three class triggers', (t) => {
    rekindle.loadState({ count: 2, legacy: id, tempers: ['power', 'heal'] })
    gear.equip(generateUnique(id === 'daggers' ? 'spear' : 'daggers'))
    dress('heavy', 'heavy', 'light', 'light')
    classes.selectClass('warrior')
    counter()
    clock += 6000
    classes.selectClass('rogue')
    for (let i = 0; i < 5; i++) attack._tick()
    assert.ok(classes.checkShieldBlock())
    attack._tick()
    dress('death', 'death')
    classes.selectClass('deathknight')
    classes.raiseArmy(1)
    for (let i = 0; i < 3; i++) {
      clock += 2000
      t.mock.timers.tick(2000)
    }
    assert.deepEqual(events.map(e => e.role), ['warrior', 'rogue', 'deathknight'])
    assert.ok(events.every(e => e.id === id))
  })
}
