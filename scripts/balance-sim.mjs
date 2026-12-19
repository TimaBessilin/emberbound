#!/usr/bin/env node
// node scripts/balance-sim.mjs [--full]
// TRACE_BOSSES=1 node scripts/balance-sim.mjs --sample thornmail/road 5 0
// Compare real combat, drops and purchases, without a DOM or a save. A fresh
// child process per route isolates module singletons, random state and timers.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { gameManager as game } from '../src/core/gameManager.js'
import { classManager as classes } from '../src/core/classManager.js'
import { heroLevelManager as levels } from '../src/core/heroLevelManager.js'
import { tokenTreeManager as tokens } from '../src/core/tokenTreeManager.js'
import { upgradeManager as upgrades } from '../src/core/upgradeManager.js'
import { prng, seedPrng } from '../src/core/prng.js'
import { questManager as quests } from '../src/quests/questManager.js'
import { equipmentManager as gear } from '../src/items/equipmentManager.js'
import { generateUnique } from '../src/items/itemData.js'
import { forgeRandom, shouldDiscard } from '../src/items/forgeService.js'
import { itemBox } from '../src/items/itemBox.js'
import { enemy } from '../src/combat/enemy.js'
import { hero } from '../src/combat/hero.js'
import { heroAutoAttack as strikes } from '../src/combat/heroAutoAttack.js'
import { lockpickGame } from '../src/combat/lockpickGame.js'

// Advance only to actual timer deadlines. Keep the game's own 1x intervals,
// even when a callback cancels another attack or starts a new wave.
function installClock() {
  let time = 0
  let serial = 0
  const timers = new Map()
  function add(callback, delay, repeat) {
    const period = Math.max(1, delay || 0)
    timers.set(++serial, { at: time + period, callback, repeat, period })
    return serial
  }
  globalThis.setTimeout = (fn, ms) => add(fn, ms, false)
  globalThis.setInterval = (fn, ms) => add(fn, ms, true)
  globalThis.clearInterval = globalThis.clearTimeout = (id) => timers.delete(id)
  Date.now = () => time
  return function until(done, timeout = 60000) {
    const end = time + timeout
    while (!done()) {
      let next
      let key
      for (const [id, timer] of timers) {
        if (!next || timer.at < next.at) {
          key = id
          next = timer
        }
      }
      assert.ok(next && next.at <= end, 'Stalled on wave ' + game.wave)
      time = next.at
      if (next.repeat) next.at += next.period
      else timers.delete(key)
      next.callback()
    }
  }
}

function equip(item) {
  const previous = gear.equip(item)
  if (previous) itemBox.keep(previous)
  game.fireEquipChanged()
  hero.recalculateMaxHp()
}

function run(route, seed, delay) {
  const until = installClock()
  seedPrng(seed)
  Math.random = prng
  const summary = { route, seed, delay }
  let wins = 0
  let losses = 0
  let lowestHp
  game.on('bossDefeated', () => wins++)
  game.on('combatHit', ({ side }) => {
    if (enemy.isBoss && side === 'hero') lowestHp = Math.min(lowestHp, hero.hp)
  })
  game.on('bossFailed', () => losses++)
  game.on('chestKilled', (wave) => lockpickGame.autoOpen(wave))
  strikes.setEnemy(enemy)
  classes.setEnemy(enemy)
  classes.setHero(hero)
  classes.init(game)
  gear.setClassManager(classes)
  quests.init()
  hero.recalculateMaxHp()
  enemy.start()
  strikes.start()
  hero.startRegenTick()

  // Both actual starter pairs and the long routes spend earned scrap.
  // Other opening loadouts are combat probes, outside the UI's lesson.
  until(() => game.scraps > 0)
  summary.firstScrap = Date.now()
  assert.equal(summary.firstScrap, 4500)
  function order(id) {
    until(() => game.scraps > 0)
    if (delay) {
      let ready = false
      setTimeout(() => { ready = true }, delay)
      until(() => ready)
    }
    assert.ok(game.spendScrap())
    equip(generateUnique(id))
    game.fireItemForged()
  }

  if (route === 'idle') {
    waitForBoss(until, 5)
    summary.autoAt = Date.now()
    until(() => losses === 1)
    summary.firstLoss = Date.now()
    until(() => Date.now() >= 120000, 121000)
    assert.equal(game.wave, 5)
    assert.ok(game.farmMode.active && !enemy.isBoss)
    assert.equal(game.scraps, game.maxScraps)
    assert.equal(losses, 1)
    assert.equal(wins, 0)
    assert.equal(game.essence, 0)
    summary.idleLevel = levels.level
    assert.ok(enemy.challengeBoss())
    until(() => losses === 2)
    assert.ok(game.farmMode.active && !enemy.isBoss)
    assert.equal(game.essence, 0)
    summary.failedAttempts = losses
  }

  order('emberblade')
  const [item, mode] = route.split('/')
  if (route !== 'emberblade') order(route === 'idle' ? 'thornmail' : item)
  if (route === 'idle') {
    assert.ok(enemy.challengeBoss())
  } else {
    waitForBoss(until, 5)
    summary.autoAt = Date.now()
  }
  const start = Date.now()
  lowestHp = hero.hp
  assert.ok(enemy.isBoss)
  const failures = losses
  until(() => wins || losses > failures)
  assert.equal(wins, 1, route + ': starter lost the first fight')
  assert.equal(game.wave, 6)
  assert.equal(game.essence, 2)
  assert.ok(game.purchaseForgeUpgrade())
  summary.fight = Date.now() - start
  summary.lowestHp = lowestHp
  if (route === 'idle') {
    waitForBoss(until, 10)
    summary.nextAutoWave = game.wave
  }
  if (mode === 'road') return followRoad(until, seed)
  return summary
}

function waitForBoss(until, wave) {
  until(() => enemy.isBoss || game.farmMode.active)
  assert.equal(game.wave, wave)
  assert.ok(enemy.isBoss && !game.farmMode.active, 'Expected automatic boss on wave ' + wave)
  assert.equal(game.retryWave, 0)
}

// Spend only what the fights grant. Review AUTO's box between bosses.
// No class, enchantment, paid reroll, chest aim assistance or repeat boss kill.
function followRoad(until, seed) {
  const data = { seed, autoBosses: 1 }
  let rolls = 0
  let retries = 0
  let wipes = 0
  let hits = 0
  game.on('combatHit', ({ side }) => {
    if (enemy.isBoss && side === 'hero') hits++
  })
  let spent = 0
  const allocation = ['power', 'vitality', 'quickness', 'power', 'quickness']
  const nodes = ['blade', 'ironSkin', 'swift', 'blade', 'bulwark', 'swift', 'critEdge', 'berserk']
  setInterval(() => {
    if (!game.spendScrap()) return
    rolls++
    const item = forgeRandom()
    game.fireItemForged()
    if (!shouldDiscard(item)) itemBox.add(item)
  }, 2000)
  while (game.wave <= 140) {
    if (retries === 8) break
    const wave = Math.ceil(game.wave / 5) * 5
    if (retries) {
      assert.ok(game.farmMode.active)
      const wait = Date.now() + 12000
      until(() => Date.now() >= wait)
      assert.ok(game.farmMode.active && !enemy.isBoss)
    } else {
      // Review drops on the last ordinary wave before each automatic encounter.
      until(() => game.wave === wave - 1)
    }
    for (const quest of quests.getActiveQuests()) {
      if (quest.claimable) quests.claim(quest.chainIdx)
    }
    while (nodes.length && tokens.buy(nodes[0])) nodes.shift()
    while (levels.statPoints) levels.allocateStat(allocation[spent++ % allocation.length])
    while (game.forgeLevel < 20 && game.essence >= game.forgeUpgradeCost) {
      assert.ok(game.purchaseForgeUpgrade())
    }
    if (game.forgeLevel >= 20) {
      for (const id of ['attackSpeed', 'heroHp', 'flatDamage']) {
        if (!upgrades.canBuy(id, game.essence)) continue
        game.spendEssence(upgrades.getCost(id))
        upgrades.buy(id)
      }
    }
    for (const item of itemBox.getAll()) {
      const previous = gear.getSlot(item.type)
      if (previous && previous.value >= item.value) continue
      itemBox.remove(item)
      equip(item)
    }
    hero.recalculateMaxHp()
    if (retries) {
      assert.ok(enemy.challengeBoss())
    } else {
      waitForBoss(until, wave)
      data.autoBosses++
    }
    hits = 0
    const start = Date.now()
    until(() => !enemy.isBoss)
    if (process.env.TRACE_BOSSES) {
      console.error({
        wave, atk: strikes.damage, interval: strikes.intervalMs, hp: hero.maxHp,
        regen: hero.regen, defense: hero.defense, hits, ms: Date.now() - start,
        won: game.wave !== wave,
      })
    }
    if (game.wave === wave) {
      wipes++
      retries++
      continue
    }
    if ([20, 40, 80, 140].includes(wave)) data['W' + wave + 's'] = Math.round(Date.now() / 1000)
    retries = 0
  }
  return { ...data, wave: game.wave, forge: game.forgeLevel, level: levels.level, rolls, wipes }
}

if (process.argv[2] === '--sample') {
  const [route, seed, delay] = process.argv.slice(3)
  console.log(JSON.stringify(run(route, Number(seed), Number(delay))))
} else {
  function simulate(...args) {
    const result = execFileSync(process.execPath, [process.argv[1], '--sample', ...args.map(String)], {
      encoding: 'utf8',
    })
    return JSON.parse(result)
  }
  function opening(routes) {
    return routes.flatMap((route) =>
      [0, 350, 1100, 3100].map((delay, i) => simulate(route, 73 + i, delay))
    )
  }
  console.log('First king, Emberblade plus a chosen piece. Delays before each craft and fight times in ms.')
  console.table(opening(['thornmail', 'crown']))
  console.log('Combat probes outside the tutorial: alternate weapons and unarmed retry after idle.')
  console.table(opening(['emberblade', 'daggers', 'hammer']))
  console.table([simulate('idle', 7, 0)])
  const count = process.argv.includes('--full') ? 100 : 12
  const runs = Array.from({ length: count }, (_, i) =>
    simulate(i % 2 ? 'crown/road' : 'thornmail/road', i + 1, 0)
  )
  const failed = runs.filter((run) => run.wave <= 140)
  if (failed.length) console.table(failed)
  assert.equal(failed.length, 0, 'A route stalled after eight retries')
  assert.ok(runs.every((run) => run.autoBosses === 28))
  console.log(count + ' clears with AUTO, earned gear, quests and upgrades. Cumulative seconds:')
  console.table(['W20s', 'W40s', 'W80s', 'W140s', 'rolls', 'wipes'].map((metric) => {
    const rows = runs.map((run) => run[metric]).sort((a, b) => a - b)
    const median = (rows[count / 2 - 1] + rows[count / 2]) / 2
    return { metric, min: rows[0], median, max: rows.at(-1) }
  }))
}
