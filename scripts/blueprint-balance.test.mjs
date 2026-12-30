// node --test scripts/blueprint-balance.test.mjs
import { test, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import { blueprints } from '../src/core/blueprints.js'
import { gameManager as game } from '../src/core/gameManager.js'
import { BALANCE } from '../src/core/balance.js'
import { seedPrng, getPrngSeed } from '../src/core/prng.js'
import { enemy } from '../src/combat/enemy.js'
import { forgeOrder, recipeCost } from '../src/items/forgeService.js'
import { ARMOR_SLOTS, ItemType, TIER_ORDER, UNIQUE_ITEMS, forgeTierWeights } from '../src/items/itemData.js'

beforeEach(() => {
  seedPrng(0x5c4011)
  game.setWave(1)
  game.maxWave = game.forgeLevel = 1
  game.scraps = game.pityCounter = game.essence = 0
  blueprints.loadState({})
})

// Exercise actual loot, boss events and bag capacity, independent of player DPS.
// Spend essence on forge upgrades, scrap on the tutorial and first craft of each scroll.
for (const armor of ['thornmail', 'crown']) {
  test('first journey can afford each new scroll on the wave it completes with ' + armor, (t) => {
    t.mock.timers.enable({ apis: ['setInterval', 'setTimeout'] })
    t.mock.method(Math, 'random', () => 0.99)
    t.after(() => enemy._stop())
    const drops = []
    t.after(
      game.on('bossDefeated', (wave, _essence, part) => {
        if (part) drops.push([wave, part])
      })
    )
    enemy.start()
    const completed = {}
    for (let wave = 1; wave <= 810; wave++) {
      assert.equal(enemy.wave, wave)
      // The Knight and Troll reduce incoming hits while guarding.
      enemy.takeDamage(enemy.hp * 2)
      if (wave <= 2) {
        assert.ok(game.spendScrap())
        blueprints.teach(wave === 1 ? 'emberblade' : armor)
      }
      if (wave === 5) assert.equal(game.scraps, recipeCost('emberblade'))
      while (game.essence >= game.forgeUpgradeCost) assert.ok(game.purchaseForgeUpgrade())
      if (wave === 105) assert.equal(game.forgeLevel, 20)
      const [source, part] = drops.at(-1) ?? []
      if (source !== wave || !part.completed) continue
      const before = game.scraps
      const item = forgeOrder(part.id)
      assert.equal(item?.unique, part.id)
      assert.equal(before - game.scraps, 5)
      completed[part.id] = wave
    }

    assert.equal(drops.length, 20)
    assert.deepEqual(completed, {
      thornmail: armor === 'thornmail' ? 20 : 55,
      daggers: 205,
      hammer: 360,
      crown: armor === 'crown' ? 315 : 395,
      bloodaxe: 580,
      spear: 630,
      maul: 810,
    })
    for (const id of Object.keys(UNIQUE_ITEMS)) assert.ok(blueprints.known(id), id)
  })
}

test('every targeting option fits a starter bag and only charges for a valid order', () => {
  game.setScraps(game.maxScraps)
  const seed = getPrngSeed()
  for (const [id, set] of [
    ['hammer'],
    ['ring', 'heavy'],
    ['helmet', 'wrong'],
    ['random', 'light'],
    ['missing'],
  ]) {
    assert.equal(forgeOrder(id, set), null)
  }
  assert.equal(getPrngSeed(), seed)
  assert.equal(game.scraps, game.maxScraps)
  for (const [id, set, cost] of [
    ['random', 'any', 1],
    ...Object.values(ItemType).map((slot) => [slot, 'any', 4]),
    ...ARMOR_SLOTS.flatMap((slot) => ['heavy', 'light', 'death'].map((set) => [slot, set, 8])),
  ]) {
    assert.equal(recipeCost(id, set), cost)
    game.setScraps(cost - 1)
    const before = getPrngSeed()
    assert.equal(forgeOrder(id, set), null)
    assert.equal(getPrngSeed(), before)
    assert.equal(game.scraps, cost - 1)
    game.setScraps(cost)
    const item = forgeOrder(id, set)
    assert.ok(item)
    assert.equal(game.scraps, 0)
    if (id !== 'random') assert.equal(item.type, id)
    if (set !== 'any') assert.equal(item.armorType, set)
    assert.ok(!item.unique)
  }
})

test('mastery starts on the following paid order and stays local to the blueprint', (t) => {
  blueprints.teach('emberblade')
  const rolls = t.mock.method(game, 'rollForgeTier')
  for (let i = 0; i < 24; i++) {
    const expected = i < 3 ? 0 : i < 8 ? 10 : i < 16 ? 20 : 30
    assert.equal(blueprints.bonus('emberblade'), expected)
    assert.equal(forgeOrder('emberblade'), null)
    game.setScraps(5)
    assert.equal(forgeOrder('emberblade').unique, 'emberblade')
    assert.equal(rolls.mock.callCount(), i + 1)
    assert.equal(rolls.mock.calls[i].arguments[0] ?? 0, expected)
    assert.equal(game.scraps, 0)
    assert.equal(blueprints.bonus('daggers'), 0)
  }
})

// Best of two independent rolls with probability b: p + b * p * (1 - p).
// Use advanced forges here so that the D pity rule has negligible impact.
test('mastery preserves tier gates and follows the capped extra-roll probability', (t) => {
  const n = 40000
  for (const level of [19, 20, 30, 40]) {
    game.forgeLevel = level
    const weights = forgeTierWeights(level)
    const top = TIER_ORDER[weights.findLastIndex((w) => w > 0)]
    const p = weights[TIER_ORDER.indexOf(top)] / weights.reduce((a, b) => a + b, 0)
    const rates = []
    for (const chance of [0, 10, 20, 30]) {
      let best = 0
      game.pityCounter = 0
      for (let i = 0; i < n; i++) {
        const tier = game.rollForgeTier(chance)
        if (tier === top) best++
        if (level === 19 && tier === 'S') assert.fail('S before forge 20')
      }
      const expected = p + (chance / 100) * p * (1 - p)
      const rate = best / n
      assert.ok(
        Math.abs(rate - expected) < 5 * Math.sqrt((expected * (1 - expected)) / n),
        level + ' / ' + chance
      )
      rates.push((100 * rate).toFixed(2))
    }
    t.diagnostic('Forge ' + level + ' ' + top + ' rates (%) at mastery 0–3: ' + rates.join(', '))
  }
})

test('extra rolls do not count twice towards the six-craft guarantee', () => {
  let streak = 0
  for (let i = 0; i < 1000; i++) {
    const tier = game.rollForgeTier(30)
    streak = tier === 'D' ? streak + 1 : 0
    assert.ok(streak < BALANCE.FORGE_PITY_LIMIT)
    assert.equal(game.pityCounter, streak)
  }
})
