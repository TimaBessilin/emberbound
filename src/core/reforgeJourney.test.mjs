import test, { beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import { gameManager as game } from './gameManager.js'
import { rekindle } from './reforgeJourney.js'
import { questManager as quests } from '../quests/questManager.js'
import { heroLevelManager as hero } from './heroLevelManager.js'
import { equipmentManager as gear } from '../items/equipmentManager.js'
import { generateUnique } from '../items/itemData.js'
import { TOKEN_TREE } from './tokenTreeManager.js'

beforeEach(() => {
  Object.assign(game, { wave: 1, maxWave: 1, tokens: 0, essence: 0, forgeLevel: 1 })
  rekindle.loadState()
  quests.loadState({ stepIndex: [], kills: 0, forges: 0 })
})

test('new journey unlocks at 331, preserves progress and only rewards a cleared run once', () => {
  const journey = { finished: true, trophies: [5, 330], failed: 5, receipt: { wave: 330 } }
  game.maxWave = 330
  assert.equal(rekindle.start(journey), 0)
  const hammer = generateUnique('hammer', 'S')
  gear.equip(hammer)
  Object.assign(game, { maxWave: 331, wave: 5, forgeLevel: 20, essence: 70, tokens: 42 })
  game.enterFarmMode(5)
  assert.deepEqual(rekindle.preview(), { cleared: 330, reward: 3, next: 370, ready: true })
  assert.equal(rekindle.start({ pending: hammer }), 0)
  assert.equal(rekindle.start(journey), 3)
  assert.equal(game.maxWave, 1)
  assert.equal(game.wave, 1)
  assert.equal(game.farmMode.active, false)
  assert.equal(game.failedBosses.size, 0)
  assert.equal(journey.receipt, null)
  assert.equal(journey.finished, false)
  assert.deepEqual(journey.trophies, [5, 330])
  assert.equal(gear.getSlot('leftHand'), hammer)
  assert.equal(game.forgeLevel, 20)
  assert.equal(game.essence, 70)
  assert.equal(game.tokens, 42)
  assert.equal(quests.getActiveQuests()[0].progress, 331)
  const saved = structuredClone(rekindle.getSerializableState())
  rekindle.loadState(saved)
  assert.equal(rekindle.start(journey), 0)
  assert.equal(rekindle.embers, 3)
  game.maxWave = 371
  assert.equal(rekindle.start(journey), 4)
  assert.equal(rekindle.count, 2)
  assert.equal(rekindle.bestWave, 371)
  assert.equal(rekindle.embers, 7)
})

test('perks spend only available embers, cap at five ranks and persist across trips', () => {
  game.maxWave = 331
  rekindle.start({})
  assert.ok(rekindle.buy('heart'))
  assert.ok(rekindle.buy('heart'))
  assert.equal(rekindle.hpMultiplier, 1.24)
  assert.equal(rekindle.buy('forge'), false)
  assert.equal(rekindle.buy('invalid'), false)
  assert.equal(rekindle.embers, 0)
  rekindle.loadState({ ...rekindle.getSerializableState(), embers: 100 })
  for (const { id, maxLevel } of rekindle.upgrades()) {
    while (rekindle.getLevel(id) < maxLevel) assert.ok(rekindle.buy(id))
    assert.equal(rekindle.buy(id), false)
  }
  assert.equal(rekindle.embers, 23)
  assert.equal(rekindle.forgeBonus, 10)
  assert.equal(rekindle.affixBonus, 0.25)
  assert.equal(rekindle.damageMultiplier, 1.6)
  assert.equal(rekindle.skillMultiplier, 1.6)
})

test('free respec refunds every allocated point once, including quest training', () => {
  hero.loadState({ level: 28, xp: 25, statPoints: 2, stats: { power: 12, vitality: 5, quickness: 11 } })
  assert.equal(hero.respec(), 28)
  assert.equal(hero.statPoints, 30)
  assert.equal(hero.spentPoints, 0)
  assert.equal(hero.respec(), 0)
  assert.equal(hero.statPoints, 30)
  assert.equal(hero.xp, 25)
  hero.allocateStat('vitality')
  assert.equal(hero.getHpBonus(), 12)
})

test('existing XP crosses the new linear thresholds on load without awarding twice', () => {
  const cost = hero.xpForLevel(30)
  assert.equal(hero.xpForLevel(31) - cost, 100)
  hero.loadState({ level: 30, xp: cost + 10, statPoints: 0 })
  hero.loadState(hero.getSerializableState())
  assert.equal(hero.xp, 10)
  assert.equal(hero.level, 31)
  assert.equal(hero.statPoints, 1)
})

test('repeat rewards cover the talent tree, with no duplicate retroactive claims', () => {
  game.maxWave = 330
  game.forgeLevel = 30
  quests.loadState({ stepIndex: [], kills: 1000, forges: 1000 })
  for (let n = 0; n < 5; n++) {
    for (const q of quests.getActiveQuests()) if (q.claimable) quests.claim(q.chainIdx)
  }
  assert.equal(game.tokens, 155)
  const total = Object.values(TOKEN_TREE)
    .flatMap((n) => n.costs)
    .reduce((a, b) => a + b, 0)
  quests.loadState({ ...quests.getSerializableState(), forges: 1200 })
  quests.claim(1)
  assert.ok(game.tokens >= total)
  quests.loadState({ stepIndex: [6, 10, 7, 2], kills: 1000, forges: 1000 })
  const before = game.tokens
  const quest = quests.getActiveQuests()[1]
  assert.equal(quest.reward.value, 48)
  assert.equal(quest.nextName, 'Forge 1030 Items')
  quests.claim(1)
  quests.loadState(quests.getSerializableState())
  quests.claim(1)
  assert.equal(game.tokens, before + 48)
})

test('a real v1 save without rekindle data can restart and persist embers exactly once', async (t) => {
  const { journey, saveManager } = await import('./saveManager.js')
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  const store = new Map()
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: { getItem: (key) => store.get(key), setItem: (key, value) => store.set(key, value) },
  })
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'localStorage', original)
    else delete globalThis.localStorage
  })
  game.maxWave = game.wave = 330
  saveManager.save()
  const data = JSON.parse(store.get('emberbound.v1'))
  delete data.game.roadCleared
  delete data.state.rekindle
  store.set('emberbound.v1', JSON.stringify(data))
  saveManager.load()
  assert.equal(rekindle.start(journey), 7)
  assert.ok(rekindle.buy('forge'))
  saveManager.save()
  rekindle.loadState()
  saveManager.load()
  assert.equal(rekindle.start(journey), 0)
  assert.equal(rekindle.forgeBonus, 2)
  assert.equal(rekindle.count, 1)
  assert.equal(rekindle.bestWave, 330)
  assert.equal(rekindle.embers, 6)
})
