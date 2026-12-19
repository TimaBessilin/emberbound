import { test } from 'node:test'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'
import { BALANCE, bossStats } from '../src/core/balance.js'
import { gameManager as game } from '../src/core/gameManager.js'
import { seedPrng } from '../src/core/prng.js'
import { TIER_ORDER, getTierForWave, forgeTierWeights } from '../src/items/itemData.js'

test('all bosses up to the Abyss scale gradually, starting with a survivable first king', () => {
  let previous = bossStats(5)
  assert.equal(previous.atk, 13)
  assert.equal(previous.hp, 90)
  for (let wave = 10; wave <= 140; wave += 5) {
    const next = bossStats(wave)
    assert.ok(next.hp > previous.hp && next.hp < previous.hp * 1.25)
    assert.ok(next.atk >= previous.atk && next.atk < previous.atk * 1.25)
    previous = next
  }
})

test('first-kill essence alone can finance all tiers before the Abyss', () => {
  // Use a new manager, including the real affordability check and rounding.
  const player = new game.constructor()
  const levels = new Map()
  for (let wave = 1; wave <= 140; wave++) {
    if (!player.isBossWave(wave)) continue
    const rank = TIER_ORDER.indexOf(getTierForWave(wave))
    player.addEssence(BALANCE.ESSENCE_PER_BOSS_BY_ZONE_RANK[rank])
    while (player.purchaseForgeUpgrade()) levels.set(player.forgeLevel, wave)
  }
  assert.deepEqual([2, 4, 10, 20].map((n) => levels.get(n)), [5, 15, 45, 105])
})

test('B, A and S are unavailable before their gate and attainable on unlock', () => {
  for (const [tier, level] of [['B', 4], ['A', 10], ['S', 20]]) {
    const index = TIER_ORDER.indexOf(tier)
    assert.equal(forgeTierWeights(level - 1)[index], 0)
    const weights = forgeTierWeights(level)
    assert.ok(weights[index] / weights.reduce((a, b) => a + b) > 0.05)
  }
})

test('a fresh forge never rolls more than five common items consecutively', () => {
  seedPrng(42)
  const player = new game.constructor()
  let streak = 0
  let longest = 0
  for (let i = 0; i < 1000; i++) {
    const tier = player.rollForgeTier()
    assert.ok(tier === 'C' || tier === 'D')
    streak = tier === 'D' ? streak + 1 : 0
    longest = Math.max(longest, streak)
    assert.equal(player.pityCounter, streak)
  }
  assert.equal(longest, 5)
})

function simulate(route, seed, delay = 0) {
  const script = fileURLToPath(new URL('./balance-sim.mjs', import.meta.url))
  return JSON.parse(execFileSync(process.execPath, [
    script, '--sample', route, String(seed), String(delay),
  ], { encoding: 'utf8' }))
}

test('the automatic first king is beatable with just the blade or either starter pair', () => {
  for (const route of ['emberblade', 'thornmail', 'crown']) {
    const run = simulate(route, 76, 3100)
    assert.ok(run.autoAt > run.firstScrap && run.autoAt < 15000)
    assert.ok(run.fight > 0 && run.fight <= 8000)
    assert.ok(run.lowestHp > 0)
  }
})

test('unarmed idle loses once, waits for each retry and resumes automatic bosses after a win', () => {
  const run = simulate('idle', 7)
  assert.equal(run.autoAt, 21000)
  assert.equal(run.firstLoss, 31000)
  assert.equal(run.failedAttempts, 2)
  assert.equal(run.nextAutoWave, 10)
})

test('earned upgrades and retries clear all 28 automatic bosses through wave 140', () => {
  const run = simulate('thornmail/road', 1)
  assert.equal(run.wave, 141)
  assert.equal(run.autoBosses, 28)
  assert.ok(run.wipes > 0)
})
