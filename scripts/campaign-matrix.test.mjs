import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { BLUEPRINTS } from '../src/core/blueprints.js'
import { planJourney } from './rekindle-route.mjs'
import { BLOOD_REWARD } from '../src/core/reforgeJourney.js'
import { LAST_WAVE } from '../src/core/balance.js'

const road = fileURLToPath(new URL('./road-reforged.mjs', import.meta.url))

function run(weapon, ...flags) {
  const child = spawnSync(process.execPath, [road, 'warrior', '1', weapon, '--json', ...flags], {
    encoding: 'utf8',
    timeout: 10000,
  })
  if (child.error) throw child.error
  assert.ok(child.stdout && [0, 1].includes(child.status), child.stderr)
  assert.doesNotMatch(child.stderr, /\[EventEmitter\]/)
  const report = JSON.parse(child.stdout)
  assert.equal(report.success, child.status === 0)
  return report
}

test('a seeded campaign earns ordinary gear and reaches the summit reproducibly', () => {
  const report = run('ordinary', '--summit')
  assert.deepEqual(run('ordinary', '--summit'), report)
  assert.equal(report.success, true)
  assert.equal(report.lastVictory.wave, LAST_WAVE)
  assert.equal(report.lastVictory.weapon, 'ordinary')
  assert.equal(report.lastVictory.role, 'warrior')
  assert.ok(!('journeys' in report))
  assert.ok(report.firstEquipped.wave > 1)
  assert.equal(report.clears, report.route.reduce((sum, wave) => sum + wave / 5, 0))
})

test('a late weapon can only count after earning its last fragment', () => {
  const early = run('maul')
  assert.equal(early.cleared, true)
  assert.equal(early.firstEquipped, null)
  assert.equal(early.targetKills, 0)
  assert.equal(early.success, false)
  const late = run('maul', '--summit')
  assert.equal(late.success, true)
  assert.equal(late.lastVictory.weapon, 'maul')
  assert.equal(late.firstEquipped.journey, late.route.length)
  assert.ok(late.firstEquipped.wave > Math.max(...BLUEPRINTS.maul.waves))
  assert.ok(late.targetKills > 0 && late.targetKills < late.clears)
})

test('the legacy route spends earned scrap and tracks the actual hunt reward on a forged item', () => {
  const report = run('emberblade', '--summit', '--legacy')
  assert.equal(report.success, true)
  assert.equal(report.strategy, 'legacy')
  assert.equal(report.earnedEmbers, 15)
  assert.deepEqual(report.journeys.map(leg => leg.net), [3, 5, 7])
  assert.deepEqual(report.journeys.map(leg => leg.hunt), [null, 'lord', 'knight'])
  for (const leg of report.journeys) {
    assert.equal(leg.startWave, 1)
    assert.equal(leg.skippedBosses, 0)
    assert.equal(leg.route, null)
    assert.equal(leg.legacy, 'daggers')
    assert.ok(leg.triggers > 0)
    assert.equal(leg.scrapSpent, 20)
    assert.ok(leg.tempers[0].wave >= 90 && leg.tempers[1].wave >= 220)
    assert.equal(leg.huntDone, leg.clears.length === 2)
    if (leg.huntDone) {
      assert.ok(leg.marks.includes(leg.hunt))
      assert.equal(leg.rune, 'might')
      assert.equal(leg.inscribed.id, leg.rune)
      assert.ok(['A', 'S'].includes(leg.inscribed.tier))
      assert.ok(leg.inscribed.wave > leg.clears.at(-1))
    }
  }
  assert.equal(report.journeys[1].huntDone, true)
})

test('the permanent pass is bought before the next restart and only pays for fought bosses', () => {
  const report = run('daggers', '--summit', '--shortcut')
  assert.equal(report.success, true)
  assert.equal(report.strategy, 'shortcut')
  assert.equal(report.earnedEmbers, 15)
  assert.equal(report.levels.shortcut, 1)
  assert.deepEqual(report.journeys.map(leg => leg.startWave), [1, 1, 220])
  assert.deepEqual(report.journeys.map(leg => leg.shortcutCost), [0, 5, 0])
  assert.deepEqual(report.journeys.map(leg => leg.net), [3, 5, 7])
  const leg = report.journeys.at(-1)
  assert.equal(leg.skippedBosses, 43)
  assert.equal(leg.route, null)
  assert.equal(report.clears, report.route.reduce((n, wave) => n + wave / 5, 0) - 43)
  assert.ok(leg.gate.essence > 0 && leg.gate.essence < 10)
  assert.ok(leg.gate.xp > 0 && leg.gate.xp < 200)
})

test('the alternate contracts reward a hammer for grounding the Wyvern', () => {
  const report = run('hammer', '--legacy', '--second-hunt')
  assert.deepEqual(report.journeys.map(leg => leg.hunt), [null, 'troll', 'wyvern'])
  const wyvern = report.journeys.at(-1)
  assert.equal(wyvern.huntDone, true)
  assert.ok(wyvern.marks.includes('wyvern'))
  assert.equal(wyvern.inscribed.id, 'might')
})

test('route options compose with the pass, not with conflicting roads or restart counts', () => {
  assert.throws(() => planJourney({ blood: true, hollow: true }), /Choose only one/)
  assert.throws(() => planJourney({ direct: true, iron: true }), /all three/)
  assert.throws(() => planJourney({ prepare: '5' }), /extra restarts/)
  assert.throws(() => planJourney({ 'from-first': true }), /Use --from-first/)
  const plan = planJourney({ hollow: true, shortcut: true, 'from-first': true, prepare: '2' })
  assert.equal(plan.restarts, 5)
  assert.equal(plan.fromFirst, true)
  assert.equal(plan.route, 'hollow')
  assert.ok(plan.flags.includes('--shortcut') && plan.flags.includes('--prepare=2'))
})

test('first return to 410 earns the chosen road currency before the summit', () => {
  const normal = run('daggers', '--legacy')
  const iron = run('daggers', '--iron', '--from-first')
  const hollow = run('daggers', '--hollow', '--from-first')
  for (const [r, route] of [[normal, null], [iron, 'iron'], [hollow, 'hollow']]) {
    assert.equal(r.milestones[1].wave, 411)
    assert.ok(r.journeys[0].seconds > 0)
    assert.deepEqual(r.journeys.map(j => j.route), Array(3).fill(route))
    assert.equal(r.milestones[1].tokens - r.milestones[0].tokens, r.journeys[0].rewards.tokens)
  }
  const base = normal.journeys[0].rewards
  assert.equal(iron.journeys[0].rewards.essence, Math.floor(base.essence * 1.3))
  assert.ok(hollow.journeys[0].rewards.tokens > base.tokens)
})

test('only a Blood summit victory deposits bonus embers, even when starting at 220', () => {
  const short = run('daggers', '--blood', '--shortcut')
  assert.equal(short.earnedEmbers, 15)
  const report = run('daggers', '--summit', '--blood', '--shortcut', '--prepare=3')
  assert.equal(report.success, true)
  assert.deepEqual(report.journeys.map(j => j.route), [null, null, null, null, null, 'blood'])
  assert.deepEqual(report.journeys.map(j => j.rewards.embers), [0, 0, 0, 0, 0, BLOOD_REWARD])
  assert.equal(report.earnedEmbers, 15 + 3 * 11 + BLOOD_REWARD)
  assert.equal(report.journeys.at(-1).startWave, 220)
  const fights = Object.values(report.encounters)
  const attempts = fights.reduce((sum, boss) => sum + boss.finalAttempts, 0)
  const defeats = fights.reduce((sum, boss) => sum + (boss.finalDefeats || 0), 0)
  assert.equal(defeats, report.failures - report.milestones.at(-3).wipes)
  assert.equal(attempts - defeats, LAST_WAVE / 5 - 43)
})

test('extra preparation spends earned embers and reuses the pass on every later journey', () => {
  const report = run('daggers', '--summit', '--iron', '--from-first', '--prepare=4', '--shortcut')
  assert.equal(report.success, true)
  assert.deepEqual(report.route, [330, 410, 490, 650, 650, 650, 650, 900])
  assert.equal(report.earnedEmbers, 59)
  assert.equal(report.journeys.reduce((sum, j) => sum + j.shortcutCost, 0), 5)
  for (const leg of report.journeys.slice(2)) assert.equal(leg.skippedBosses, 43)
  for (const id of ['heart', 'might', 'mastery']) assert.equal(report.levels[id], 5)
})
