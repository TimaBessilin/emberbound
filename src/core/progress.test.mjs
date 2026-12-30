import { afterEach, beforeEach, test } from 'node:test'
import assert from 'node:assert/strict'
import { gameManager as game } from './gameManager.js'
import { classManager as classes } from './classManager.js'
import { equipmentManager as gear } from '../items/equipmentManager.js'
import { generate, generateUnique, ARMOR_SLOTS } from '../items/itemData.js'
import { shouldDiscard, autoForgeSettings as filters } from '../items/forgeService.js'
import { itemBox } from '../items/itemBox.js'
import { enemy } from '../combat/enemy.js'
import { hero } from '../combat/hero.js'
import { heroAutoAttack as attacks } from '../combat/heroAutoAttack.js'

import { journey, saveManager, restReward } from './saveManager.js'
import { heroLevelManager as levels } from './heroLevelManager.js'
import { skillTreeManager as skills } from './skillTreeManager.js'
import { upgradeManager as upgrades } from './upgradeManager.js'
import { getPrngSeed, seedPrng } from './prng.js'

// No browser profile or Node storage is read, even on runtimes with native
// localStorage. Install our own clean memory store before each save test.
function memoryStorage(t) {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  const records = new Map()
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (id) => records.get(id) ?? null,
      setItem: (id, value) => records.set(id, String(value)),
    },
  })
  t.after(() => {
    if (descriptor) Object.defineProperty(globalThis, 'localStorage', descriptor)
    else delete globalThis.localStorage
  })
  return records
}

beforeEach((t) => {
  t.mock.timers.enable({ apis: ['Date', 'setInterval', 'setTimeout'] })
  t.mock.method(performance, 'now', () => Date.now())
  game.failedBosses.clear()
  game.exitFarmMode()
  journey.failed = 0
  journey.pending = null
  game.roadCleared = false
  game.setWave(5)
  game.maxWave = 5
  game.essence = 0
  game.scraps = 0
  game.forgeLevel = 1
  levels.loadState({ level: 1, xp: 0, statPoints: 0 })
  upgrades.loadState({ xpBonus: 0 })
  Object.assign(filters, { discardWorse: true, discardEqual: false, discardTiers: new Set() })
  gear.setClassManager(classes)
  classes.forceDeselect()
  gear.clearAll()
  itemBox.clearAll()
  hero.recalculateMaxHp()
  attacks.setEnemy(enemy)
  enemy.start()
})

afterEach(() => enemy._stop())

function equip(item) {
  gear.equip(item)
  game.fireEquipChanged()
  hero.recalculateMaxHp()
}

test('wave four leads directly to the king, only a loss opens farm, every later boss starts automatically', () => {
  game.setWave(4)
  enemy.start()
  assert.equal(enemy.name, 'Goblin')
  enemy.takeDamage(enemy.hp)
  assert.equal(game.wave, 5)
  assert.equal(enemy.name, 'Goblin King')
  assert.equal(enemy.challengeBoss(), false)
  assert.equal(enemy.travelToWave(1), false)
  assert.equal(game.farmMode.active, false)

  for (let defeats = 0; defeats < 2; defeats++) {
    hero.takeDamage(999)
    assert.ok(game.farmMode.active && !enemy.isBoss)
    assert.equal(enemy.wave, 4)
    assert.deepEqual([...game.failedBosses], [5])
    enemy.takeDamage(enemy.hp)
    assert.equal(game.wave, 5)
    assert.equal(game.essence, 0)
    assert.ok(enemy.challengeBoss())
    assert.equal(hero.hp, hero.maxHp)
    assert.equal(enemy.hp, enemy.maxHp)
    assert.equal(enemy.challengeBoss(), false)
  }
  enemy.takeDamage(enemy.hp)
  assert.equal(game.wave, 6)
  assert.equal(game.maxWave, 6)
  assert.equal(game.essence, 2)
  assert.equal(game.failedBosses.size, 0)
  assert.equal(enemy.travelToWave(7), false)
  for (let i = 6; i <= 9; i++) enemy.takeDamage(enemy.hp)
  assert.equal(game.wave, 10)
  assert.ok(enemy.isBoss && !game.farmMode.active)
  assert.equal(game.essence, 2)
})

test('travel remembers separate defeats and a victory only unlocks its own gate', (t) => {
  memoryStorage(t)
  game.setWave(10)
  game.maxWave = 10
  enemy.start()
  hero.takeDamage(999)
  assert.ok(enemy.travelToWave(5) && enemy.isBoss)
  hero.takeDamage(999)
  assert.ok(enemy.travelToWave(1))
  saveManager.save()
  game.failedBosses.clear()
  saveManager.load()
  enemy.start()
  assert.ok(enemy.travelToWave(10) && game.farmMode.active)
  assert.ok(enemy.travelToWave(4))
  enemy.takeDamage(enemy.hp)
  assert.equal(game.wave, 5)
  assert.ok(game.farmMode.active && !enemy.isBoss)
  assert.ok(enemy.challengeBoss())
  enemy.takeDamage(enemy.hp)
  assert.deepEqual([...game.failedBosses], [10])
  assert.ok(enemy.travelToWave(10) && game.farmMode.active)
  assert.ok(enemy.travelToWave(5) && enemy.isBoss)
})

test('older saves distinguish unopened gates, farm after defeat and an active retry', (t) => {
  const records = memoryStorage(t)
  saveManager.save()
  const legacy = JSON.parse(records.get('emberbound.v1'))
  delete legacy.game.failedBosses
  legacy.farm = { active: true, bossWave: 5 }
  delete legacy.journey.failed
  function restore() {
    records.set('emberbound.v1', JSON.stringify(legacy))
    saveManager.load()
    enemy.start()
    assert.equal(game.essence, 0)
  }
  restore()
  assert.ok(enemy.isBoss && !game.farmMode.active)
  legacy.journey.failed = 5
  restore()
  assert.ok(game.farmMode.active && !enemy.isBoss)
  legacy.farm = { active: false, bossWave: 0 }
  restore()
  assert.ok(enemy.isBoss && !game.farmMode.active)
})

test('leaving mid-fight restarts both sides without awarding a victory, including a rematch at the growth breakpoint', (t) => {
  memoryStorage(t)
  game.setWave(140)
  game.maxWave = 140
  enemy.start()
  const wins = []
  t.after(game.on('bossDefeated', (wave, amount) => wins.push([wave, amount])))
  for (let attempt = 0; attempt < 2; attempt++) {
    assert.ok(enemy.isBoss)
    enemy.takeDamage(2)
    hero.takeDamage(2)
    saveManager.save()
    game.retryWave = 0
    game.failedBosses.clear()
    saveManager.load()
    journey.lastVisit = Date.now() - 3600000
    assert.ok(saveManager.offline())
    enemy.start()
    assert.equal(game.wave, 140)
    assert.ok(enemy.isBoss && !game.farmMode.active)
    assert.equal(hero.hp, hero.maxHp)
    assert.equal(enemy.hp, enemy.maxHp)
    assert.equal(wins.length, 0)
    assert.equal(game.essence, 0)
    if (attempt === 0) {
      hero.takeDamage(99999)
      assert.ok(enemy.challengeBoss())
    }
  }
  enemy.takeDamage(enemy.hp)
  const paid = game.essence
  assert.ok(paid > 0)
  saveManager.save()
  saveManager.load()
  enemy.start()
  assert.deepEqual(wins, [[140, paid]])
  assert.equal(game.essence, paid)
  assert.equal(game.wave, 141)
  assert.equal(game.maxWave, 141)
  assert.equal(game.failedBosses.size, 0)
  assert.equal(enemy.isBoss, false)
})

test('Emberblade deals delayed damage only to the target that was struck', (t) => {
  equip(generateUnique('emberblade'))
  attacks._tick()
  assert.equal(enemy.maxHp - enemy.hp, 15)
  t.mock.timers.tick(600)
  assert.equal(enemy.maxHp - enemy.hp, 19)
  attacks._tick()
  enemy.takeDamage(enemy.hp)
  t.mock.timers.tick(600)
  assert.equal(enemy.hp, enemy.maxHp)
})

test('a shield adds defense, Thornmail reflects raw attack on damage taken', (t) => {
  const shield = generate('rightHand', 'B')
  equip(shield)
  assert.equal(shield.statKey, 'armor')
  assert.equal(hero.defense, shield.value)
  assert.equal(attacks.damage, 5)
  equip(generateUnique('thornmail'))
  const raw = Math.round(enemy.attack * enemy.mechanics.preview.multiplier)
  t.mock.timers.tick(2000)
  assert.ok(hero.hp < hero.maxHp)
  assert.equal(enemy.maxHp - enemy.hp, Math.round(raw * 0.6))
})

test('Frost Hammer rescales the remaining attack time and daggers double every third hit', (t) => {
  t.mock.timers.tick(1000)
  equip(generateUnique('hammer'))
  assert.equal(enemy.attackInterval, 2200)
  t.mock.timers.tick(1099)
  assert.equal(hero.hp, hero.maxHp)
  t.mock.timers.tick(1)
  assert.ok(hero.hp < hero.maxHp)
  equip(generateUnique('daggers'))
  assert.equal(enemy.attackInterval, 2000)
  for (const damage of [15, 15, 30, 15]) {
    const before = enemy.hp
    attacks._tick()
    assert.equal(before - enemy.hp, damage)
  }
})

test('a Hollow Crown gives up max HP for double-hit chance', (t) => {
  equip(generateUnique('crown'))
  assert.equal(hero.maxHp, 48)
  assert.equal(Math.round(hero.critChance * 100), 30)
  t.mock.method(Math, 'random', () => 0.29)
  attacks._tick()
  assert.equal(enemy.maxHp - enemy.hp, 10)
})

test('the box keeps weaker alternative sets, signatures and the best comparable item on reload', () => {
  const current = { ...generate('helmet', 'B'), armorType: 'heavy', value: 15 }
  const alternate = { ...generate('helmet', 'C'), armorType: 'light', value: 6 }
  const named = generateUnique('crown')
  equip(current)
  assert.equal(shouldDiscard(alternate), false)
  assert.equal(shouldDiscard(named), false)
  assert.equal(shouldDiscard({ ...current, value: 14 }), true)
  for (const item of [alternate, current, named, { ...alternate, value: 9 }]) itemBox.add(item)
  const saved = JSON.parse(JSON.stringify(itemBox.getSerializableState()))
  itemBox.clearAll()
  itemBox.loadState(saved)
  assert.deepEqual(
    itemBox.getAll().map((item) => item.value),
    [9, 15, 7]
  )
  itemBox.remove(itemBox.get(named))
  assert.equal(itemBox.getAll().length, 2)
})

test('an active Warrior shield blocks damage and cannot be recast by changing equipment', () => {
  for (const slot of ARMOR_SLOTS) equip({ ...generate(slot, 'D'), armorType: 'heavy' })
  classes.selectClass('warrior')
  assert.ok(classes.activateAbility())
  assert.ok(classes.checkShieldBlock())
  equip(generateUnique('crown'))
  equip({ ...generate('boots', 'D'), armorType: 'light' })
  assert.equal(classes.selectedClass, 'warrior')
  equip({ ...generate('coat', 'D'), armorType: 'light' })
  assert.equal(classes.selectedClass, null)
  assert.equal(classes.checkShieldBlock(), false)
  equip({ ...generate('helmet', 'D'), armorType: 'heavy' })
  classes.selectClass('warrior')
  assert.equal(classes.activateAbility(), false)
})

test('a high-level forge never interrupts the road to a boss, even on the lowest roll', (t) => {
  t.mock.method(Math, 'random', () => 0)
  game.forgeLevel = 10
  game.setWave(1)
  enemy.start()
  for (let wave = 1; wave < 5; wave++) {
    assert.equal(enemy.wave, wave)
    enemy.takeDamage(enemy.hp)
    assert.equal(game.wave, wave + 1)
  }
  assert.ok(!game.farmMode.active && enemy.isBoss)
  assert.equal(itemBox.getAll().length, 0)
})

test('old save drops retired lock data without losing gear or the active forge order', (t) => {
  const records = memoryStorage(t)
  itemBox.add(generateUnique('hammer'))
  saveManager.save()
  const data = JSON.parse(records.get('emberbound.v1'))
  data.game.lockpicks = 8
  data.journey.autoOpen = true
  data.journey.order = { id: 'helmet', armor: 'light' }
  records.set('emberbound.v1', JSON.stringify(data))
  itemBox.clearAll()
  saveManager.load()
  saveManager.save()
  const current = JSON.parse(records.get('emberbound.v1'))
  assert.ok(!('lockpicks' in current.game) && !('autoOpen' in current.journey))
  assert.equal(itemBox.getAll()[0].unique, 'hammer')
  assert.deepEqual(current.journey.order, data.journey.order)
  delete journey.order
})

test('save and return preserve farm, pending comparison, filters, stash, signatures and seed', (t) => {
  const records = memoryStorage(t)
  seedPrng(123)
  equip(generateUnique('emberblade'))
  itemBox.add(generateUnique('hammer'))
  itemBox.add(generateUnique('daggers'))
  const pending = generateUnique('crown', 'C')
  Object.assign(filters, { discardTiers: new Set(['D', 'C']), discardEqual: true, discardWorse: false })
  Object.assign(journey, { pending, lesson: 2, auto: true, muted: true, trophies: [5] })
  game.setWave(10)
  game.maxWave = 10
  game.forgeLevel = 2
  game.scraps = 8
  enemy.start()
  hero.takeDamage(999)
  saveManager.save()
  assert.deepEqual([...records.keys()], ['emberbound.v1'])

  seedPrng(999)
  gear.clearAll()
  itemBox.clearAll()
  game.exitFarmMode()
  game.failedBosses.clear()
  game.setWave(1)
  game.maxWave = 1
  game.forgeLevel = 1
  game.scraps = 0
  Object.assign(journey, {
    pending: null,
    lesson: 0,
    auto: false,
    muted: false,
    trophies: [],
  })
  Object.assign(filters, { discardTiers: new Set(), discardEqual: false, discardWorse: true })
  saveManager.load()
  assert.deepEqual(game.farmMode, { active: true, bossWave: 10 })
  enemy.start()
  assert.equal(game.wave, 10)
  assert.equal(game.maxWave, 10)
  assert.equal(enemy.wave, 9)
  assert.equal(enemy.isBoss, false)
  assert.equal(game.forgeLevel, 2)
  assert.equal(game.scraps, 8)
  assert.equal(getPrngSeed(), 123)
  assert.deepEqual(journey.pending, pending)
  assert.equal(journey.lesson, 2)
  assert.ok(journey.auto && journey.muted)
  assert.deepEqual(journey.trophies, [5])
  assert.equal(gear.getSlot('leftHand').unique, 'emberblade')
  assert.deepEqual(
    itemBox.getAll().map((item) => item.unique),
    ['hammer', 'daggers']
  )
  assert.deepEqual(filters.discardTiers, new Set(['D', 'C']))
  assert.ok(filters.discardEqual && !filters.discardWorse)
  assert.equal(shouldDiscard(generate('bag', 'D')), true)
  assert.equal(shouldDiscard(generateUnique('crown', 'D')), false)
})

test('a lighter low-stat helm completes Rogue and saves class, attack bonus and cooldown', (t) => {
  memoryStorage(t)
  for (const type of ARMOR_SLOTS) equip({ ...generate(type, 'B'), armorType: 'light' })
  equip({ ...generate('helmet', 'B'), armorType: 'heavy', value: 15 })
  const hat = { ...generate('helmet', 'C'), armorType: 'light', value: 6 }
  filters.discardTiers.add('C')
  assert.equal(shouldDiscard(hat), false)
  assert.equal(gear.attackBonus, 0)
  equip(hat)
  assert.equal(gear.attackBonus, 20)
  classes.selectClass('rogue')
  assert.equal(gear.attackBonus, 52)
  assert.equal(skills.getLevel('rogue_base'), 1)
  assert.ok(classes.activateSkill('rogue_base'))
  assert.equal(classes.rollCrit(), 2.5)
  assert.equal(classes.getChargesFor('rogue_base'), 1)
  saveManager.save()
  classes.forceDeselect()
  gear.clearAll()
  saveManager.load()
  assert.equal(classes.selectedClass, 'rogue')
  assert.equal(gear.attackBonus, 52)
  assert.equal(classes.activateSkill('rogue_base'), false)
  assert.equal(classes.activateSkill('warrior_base'), false)
})

test('camp ignores short and negative absences, caps storage at capacity and XP at 120 minutes', () => {
  assert.equal(restReward(-60000, 10, 5), null)
  assert.equal(restReward(59999, 10, 5), null)
  assert.deepEqual(restReward(60000, 10, 3), { minutes: 1, scraps: 2, xp: 2 })
  assert.deepEqual(restReward(60000, 1, 0), { minutes: 1, scraps: 0, xp: 1 })
  assert.deepEqual(restReward(48 * 3600000, 10, 3), { minutes: 240, scraps: 3, xp: 240 })
})

test('offline rewards apply once without moving the wave or granting boss currency', (t) => {
  memoryStorage(t)
  hero.takeDamage(999)
  game.scraps = 9
  upgrades.loadState({ xpBonus: 1 })
  journey.lastVisit = Date.now() - 10 * 60000
  const result = saveManager.offline()
  assert.equal(result.scraps, 1)
  assert.equal(result.xp, 11)
  assert.equal(game.scraps, 10)
  assert.equal(levels.xp, 11.5)
  assert.equal(game.essence, 0)
  assert.equal(game.wave, 5)
  assert.ok(game.farmMode.active)
  assert.equal(saveManager.offline(), null)
  saveManager.load()
  assert.equal(saveManager.offline(), null)
  assert.equal(levels.xp, 11.5)
})

test('Death Knight summons attack, then disappear when the armor set breaks', (t) => {
  classes.setEnemy(enemy)
  for (const slot of ARMOR_SLOTS) equip({ ...generate(slot, 'B'), armorType: 'death' })
  classes.selectClass('deathknight')
  hero.recalculateMaxHp()
  assert.equal(hero.maxHp, 60 + 30 + 4 * 12 - 10)
  assert.equal(classes.activateSkill('dk_base'), true)
  assert.equal(classes.isSkillActive('dk_base'), true)
  t.mock.timers.tick(2000)
  assert.ok(enemy.hp < enemy.maxHp)
  equip(generateUnique('thornmail'))
  equip({ ...generate('boots', 'D'), armorType: 'light' })
  assert.equal(classes.selectedClass, 'deathknight')
  equip({ ...generate('coat', 'D'), armorType: 'light' })
  assert.equal(classes.selectedClass, null)
  assert.equal(classes.isSkillActive('dk_base'), false)
  const hp = enemy.hp
  const raw = Math.round(enemy.attack * enemy.mechanics.preview.multiplier)
  t.mock.timers.tick(2000)
  assert.equal(enemy.hp, hp - Math.round(raw * 0.6))
})

test('autosave collects synchronous changes, pagehide also saves a last-minute switch', async (t) => {
  const records = memoryStorage(t)
  globalThis.window = new EventTarget()
  globalThis.document = new EventTarget()
  t.after(() => {
    delete globalThis.window
    delete globalThis.document
  })
  t.after(saveManager.startAutoSave())
  game.addScraps(4)
  game.addEssence(2)
  assert.ok(game.purchaseForgeUpgrade())
  itemBox.add(generateUnique('hammer'))
  await Promise.resolve()
  const saved = JSON.parse(records.get('emberbound.v1'))
  assert.equal(saved.game.scraps, 4)
  assert.equal(saved.game.forgeLevel, 2)
  assert.equal(saved.state.itemBox[0].unique, 'hammer')
  journey.auto = !journey.auto
  window.dispatchEvent(new Event('pagehide'))
  assert.equal(JSON.parse(records.get('emberbound.v1')).journey.auto, journey.auto)
})

test('dismissing a weaker roll keeps it separate from AUTO across reloads', () => {
  const helm = generate('helmet', 'B')
  itemBox.add({ ...helm, value: 15 })
  itemBox.keep({ ...helm, value: 6 })
  itemBox.keep({ ...helm, value: 6 })
  itemBox.add({ ...helm, value: 17 })
  itemBox.loadState(JSON.parse(JSON.stringify(itemBox.getSerializableState())))
  assert.deepEqual(
    itemBox.getAll().map((i) => i.value),
    [17, 6]
  )
  itemBox.remove(itemBox.getAll()[1])
  assert.equal(itemBox.getAll()[0].value, 17)
})

test('switching to a smaller bag preserves over-cap scrap until it is spent', () => {
  equip({ ...generate('bag', 'B'), value: 35 })
  game.setScraps(45)
  equip({ ...generate('bag', 'D'), value: 3 })
  assert.equal(game.maxScraps, 13)
  assert.equal(game.addScraps(5), 0)
  assert.equal(game.spendScrap(2), true)
  assert.equal(game.scraps, 43)
  assert.equal(game.spendScrap(44), false)
  assert.equal(game.scraps, 43)
})

test('the final dragon can be retried, pays once and stays cleared through reload and travel', async (t) => {
  memoryStorage(t)
  const { LAST_WAVE } = await import('./balance.js')
  const { rekindle } = await import('./reforgeJourney.js')
  const { questManager: quests } = await import('../quests/questManager.js')
  rekindle.loadState()
  game.maxWave = LAST_WAVE
  game.setWave(LAST_WAVE)
  enemy.start()
  assert.equal(enemy.name, 'Ancient Dragon')
  assert.equal(rekindle.preview().cleared, LAST_WAVE - 1)
  hero.takeDamage(99999)
  assert.ok(game.farmMode.active)
  saveManager.save()
  saveManager.load()
  enemy.start()
  assert.ok(enemy.challengeBoss())
  enemy.takeDamage(enemy.hp)
  const payout = game.essence
  assert.ok(payout > 0 && game.atSummit)
  assert.equal(rekindle.preview().cleared, LAST_WAVE)
  saveManager.save()
  game.roadCleared = false
  saveManager.load()
  enemy.start()
  assert.ok(game.atSummit)
  assert.ok(enemy.travelToWave(1))
  assert.ok(enemy.travelToWave(LAST_WAVE))
  assert.equal(enemy.travelToWave(LAST_WAVE + 1), false)
  game.forgeLevel = 20
  t.mock.method(Math, 'random', () => 0)
  for (let i = 0; i < 5; i++) {
    assert.ok(!enemy.isBoss)
    assert.equal(enemy.challengeBoss(), false)
    enemy.takeDamage(enemy.hp)
    assert.equal(game.wave, LAST_WAVE)
    assert.equal(game.essence, payout)
  }
  quests.loadState({ stepIndex: [4] })
  assert.equal(quests.getActiveQuests()[0].condition.target, LAST_WAVE)
  quests.claim(0)
  assert.ok(!quests.getActiveQuests().some((q) => q.condition.type === 'wave'))
  assert.ok(rekindle.start(journey) > 0)
  assert.equal(game.roadCleared, false)
  assert.equal(game.wave, 1)
  assert.equal(rekindle.bestWave, LAST_WAVE)
})

test('pre-cap campaigns retain their historical record without repeating the last gate', async (t) => {
  const records = memoryStorage(t)
  const { LAST_WAVE } = await import('./balance.js')
  const { rekindle } = await import('./reforgeJourney.js')
  records.set('emberbound.v1', JSON.stringify({
    game: { wave: 919, maxWave: 938, failedBosses: [LAST_WAVE] },
    state: { rekindle: { bestWave: 982 } },
    journey: { lesson: 2 },
  }))
  saveManager.load()
  enemy.start()
  assert.ok(game.atSummit)
  assert.equal(game.maxWave, LAST_WAVE)
  assert.equal(rekindle.bestWave, 982)
  assert.ok(!game.farmMode.active && !enemy.isBoss)
  saveManager.save()
  saveManager.load()
  assert.equal(rekindle.bestWave, 982)
})
