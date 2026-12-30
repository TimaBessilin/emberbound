#!/usr/bin/env node
// node scripts/campaign-matrix.mjs [--seeds=1,2,3] [--once|--twice|--direct|--legacy] [--iron|--hollow|--blood] [--from-first] [--shortcut] [--prepare=0] [--second-hunt] [--json]
// Use a fresh process for every journey so timers, equipment, quests, bonuses
// and singleton listeners cannot be inherited from another build.
import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { availableParallelism } from 'node:os'
import { parseArgs, promisify } from 'node:util'
import { fileURLToPath } from 'node:url'
import { planJourney, strategyOptions } from './rekindle-route.mjs'
import { LAST_WAVE } from '../src/core/balance.js'
import { bossNameForWave } from '../src/combat/bossMechanics.js'
import { CLASS_ARMOR_TYPE, UNIQUE_ITEMS } from '../src/items/itemData.js'

const { values } = parseArgs({
  options: {
    seeds: { type: 'string', default: '1,2,3' },
    json: { type: 'boolean' },
    ...strategyOptions,
  },
})
const { flags } = planJourney(values)

function mean(rows, getValue) {
  return rows.length ? +(rows.reduce((sum, row) => sum + getValue(row), 0) / rows.length).toFixed(1) : null
}

assert.match(values.seeds, /^\d+(,\d+)*$/)
const seeds = values.seeds.split(',').map(Number)
assert.ok(seeds.every((seed) => seed <= 0xffffffff) && new Set(seeds).size === seeds.length, 'Use distinct uint32 seeds')
const road = fileURLToPath(new URL('./road-reforged.mjs', import.meta.url))
const weapons = ['ordinary', ...Object.keys(UNIQUE_ITEMS).filter((id) => UNIQUE_ITEMS[id].type === 'leftHand')]
const launch = promisify(execFile)
async function runTrial({ role, weapon, seed }) {
  const args = [road, role, String(seed), weapon, '--summit', '--json', ...flags]
  // The simulator uses status 1 for a completed trial that hit a limit.
  // A crash or timeout is a broken run and must never count as a defeat.
  const result = await launch(process.execPath, args, { timeout: 30000 }).catch(error => {
    if (error.code !== 1 || !error.stdout) throw error
    return error
  })
  assert.doesNotMatch(result.stderr, /\[EventEmitter\]/)
  const row = JSON.parse(result.stdout)
  assert.equal(row.success, !result.code)
  const fights = Object.values(row.encounters)
  assert.equal(fights.reduce((n, boss) => n + boss.wins, 0), row.clears)
  assert.equal(Object.values(row.losses).reduce((n, losses) => n + losses, 0), row.failures)
  if (row.success) {
    assert.equal(fights.reduce((n, boss) => n + boss.attempts, 0), row.clears + row.failures)
    assert.equal(row.lastVictory.wave, LAST_WAVE)
    assert.equal(row.lastVictory.role, role)
    assert.equal(row.lastVictory.weapon, weapon)
    const skipped = row.journeys?.reduce((sum, leg) => sum + leg.skippedBosses, 0) ?? 0
    assert.equal(row.clears + skipped, row.route.reduce((sum, wave) => sum + wave / 5, 0))
  }
  return row
}

// Preserve the role, weapon and seed order regardless of completion time.
const builds = Object.keys(CLASS_ARMOR_TYPE).flatMap(role => weapons.map(weapon => ({ role, weapon })))
const jobs = builds.flatMap(build => seeds.map(seed => ({ ...build, seed })))
const runs = []
let cursor = 0
await Promise.all(Array.from({ length: Math.min(4, availableParallelism()) }, async () => {
  while (cursor < jobs.length) {
    const index = cursor++
    runs[index] = await runTrial(jobs[index])
  }
}))

const summary = builds.map(({ role, weapon }, index) => {
  const trials = runs.slice(index * seeds.length, (index + 1) * seeds.length)
  const wins = trials.filter((row) => row.success)
  const journeys = trials.flatMap(row => row.journeys ?? [])
  const finalRoads = wins.flatMap(row => row.journeys?.slice(-1) ?? [])
  return {
    role,
    weapon,
    wins: wins.length + '/' + trials.length,
    minWave: Math.min(...trials.map((row) => row.wave)),
    meanWinMinutes: mean(wins, row => row.seconds / 60),
    totalLosses: trials.reduce((n, row) => n + row.failures, 0),
    ...(journeys.length ? {
      meanRoadMinutes: mean(finalRoads, leg => leg.seconds / 60),
      meanEssence: mean(finalRoads, leg => leg.rewards.essence),
      meanTokens: mean(finalRoads, leg => leg.rewards.tokens),
      meanEmbers: mean(finalRoads, leg => leg.rewards.embers),
      tempers: journeys.reduce((sum, leg) => sum + leg.tempers.length, 0),
      hunts: journeys.filter(leg => leg.huntDone).length + '/' + journeys.filter(leg => leg.hunt).length,
      runesForged: journeys.filter(leg => leg.inscribed).length,
    } : {}),
  }
})
// Include earlier clears even when the build eventually hits the retry
// limit. Comparing only summit winners would hide the early route economy.
const byReturn = runs[0].strategy ? runs[0].route.slice(1).flatMap((goal, index) => {
  const entered = runs.map(r => r.journeys[index]).filter(Boolean)
  if (!entered.length) return []
  const cleared = entered.filter(leg => leg.completed)
  return {
    restart: index + 1, goal, route: entered[0].route ?? 'normal',
    clearances: cleared.length + '/' + entered.length,
    meanSeconds: mean(cleared, leg => leg.seconds),
    meanEssence: mean(cleared, leg => leg.rewards.essence),
    meanTokens: mean(cleared, leg => leg.rewards.tokens),
    meanEmbers: mean(cleared, leg => leg.rewards.embers),
  }
}) : undefined
const stops = runs.filter((row) => !row.success)
// Separate failed attempts and actual roadblocks. A build can lose a fight
// repeatedly, win on a rematch and still finish the whole campaign.
const byBoss = Object.keys(runs[0].encounters).map(boss => {
  const fights = runs.map(run => run.encounters[boss]).filter(Boolean)
  const attempts = fights.reduce((sum, fight) => sum + (fight.finalAttempts || 0), 0)
  const defeats = fights.reduce((sum, fight) => sum + (fight.finalDefeats || 0), 0)
  const blocked = stops.filter(run => run.milestones.at(-1).journey === run.route.length &&
    ['retry limit', 'boss timeout'].includes(run.stopped) &&
    bossNameForWave(run.wave) === boss).length
  return { boss, attempts, defeats, blocked }
})
if (values.json) console.log(JSON.stringify({ summary, byReturn, byBoss, runs }))
else {
  if (byReturn) console.log('Strategy', runs[0].strategy, '| Times and rewards average clears only. Per-build rewards cover the final road.')
  console.log('Seeds', seeds.join(', '), '| Route', runs[0].route.join(' → '), '| Combat + farming time, menus excluded')
  if (byReturn) console.table(byReturn)
  console.table(summary)
  console.log('Final ascent only. Blocked counts builds that hit the retry limit or boss timeout.')
  console.table(byBoss)
  if (stops.length) console.table(stops.map(({ role, weapon, seed, wave, stopped }) => ({ role, weapon, seed, wave, stopped })))
  console.log(runs.length - stops.length, 'of', runs.length, 'cleared wave', LAST_WAVE, 'with the requested class and weapon.')
}
if (stops.length) process.exitCode = 1
