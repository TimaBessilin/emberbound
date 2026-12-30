// Optional campaign strategy. All rewards, costs and hunt outcomes come from
// gameplay. In particular, arriving on wave 220 is not a win over 43 bosses.
import assert from 'node:assert/strict'
import { equipmentManager } from '../src/items/equipmentManager.js'
import { gameManager as game } from '../src/core/gameManager.js'
import { heroLevelManager as levels } from '../src/core/heroLevelManager.js'
import { rekindle, ROUTES } from '../src/core/reforgeJourney.js'

const shorter = { direct: 0, once: 1, twice: 2 }
const options = [...Object.keys(shorter), ...ROUTES, 'legacy', 'shortcut', 'second-hunt', 'from-first']
export const strategyOptions = {
  ...Object.fromEntries(options.map(key => [key, { type: 'boolean' }])),
  prepare: { type: 'string', default: '0' },
}

// Explicit routes include the imprint and hunt strategy so the comparison
// with --legacy changes just the final road. Skipping is independent of it.
export function planJourney(values) {
  const routes = ROUTES.filter(key => values[key])
  const early = Object.keys(shorter).filter(key => values[key])
  assert.ok(routes.length <= 1, 'Choose only one of --iron, --hollow or --blood')
  assert.ok(early.length <= 1, 'Choose a single restart count')
  const route = routes[0] ?? null
  const shortcut = !!values.shortcut
  const fromFirst = !!values['from-first']
  const extra = Number(values.prepare ?? '0')
  assert.ok(Number.isInteger(extra) && extra >= 0 && extra <= 4, 'Choose 0 to 4 extra restarts at wave 650')
  assert.ok(!fromFirst || route, 'Use --from-first with --iron, --hollow or --blood')
  const parts = [route, shortcut && 'shortcut', fromFirst && 'from-first'].filter(Boolean)
  if (!parts.length && (values.legacy || extra)) parts.push('legacy')
  if (extra) parts.push('prepare=' + extra)
  const strategy = parts.join('+') || null
  assert.ok(!strategy || !early.length, 'Route comparisons use all three restarts')
  assert.ok(strategy || !values['second-hunt'], 'Alternate hunts require --legacy, --shortcut or a road')
  const flags = options.filter(key => values[key]).map(key => '--' + key)
  if (extra) flags.push('--prepare=' + extra)
  return {
    strategy, route, shortcut, fromFirst, extra, secondHunt: values['second-hunt'],
    restarts: shorter[early[0]] ?? 3 + extra, flags,
  }
}

function totalXp() {
  let xp = levels.xp
  for (let i = 1; i < levels.level; i++) xp += levels.xpForLevel(i)
  return xp
}

export function rekindleRoute(plan, role, weapon) {
  const journeys = []
  let leg, started, initialXp, scrap
  // Track actual positive deposits, including grouped quest claims and the
  // summit bonus. Purchases and the next restart are not route rewards.
  for (const currency of ['tokens', 'essence', 'embers']) {
    const source = currency === 'embers' ? rekindle : game
    let before = source[currency]
    source.on(source === game ? currency + 'Changed' : 'changed', () => {
      const current = source[currency]
      if (leg && current > before) leg.rewards[currency] += current - before
      before = current
    })
  }
  game.on('legacy', () => {
    if (leg) leg.triggers++
  })
  game.on('enemyKilled', (_, collected) => {
    if (leg && !leg.gate) scrap += collected
  })
  game.on('bossDefeated', (wave) => {
    if (!leg || leg.gate || wave !== 220) return
    leg.gate = {
      seconds: Math.round((performance.now() - started) / 1000),
      xp: Math.round(totalXp() - initialXp),
      level: levels.level,
      essence: leg.rewards.essence,
      scrap,
    }
  })

  return {
    strategy: plan.strategy,
    journeys,
    start(journey) {
      // Pair slow swings with frost once the hammer page is complete. Fast
      // blades add a burn, the remaining builds take two extra strikes.
      const priority = ['daggers', 'hammer', 'ordinary'].includes(weapon)
        ? ['emberblade', 'daggers']
        : ['daggers', 'emberblade']
      if (weapon === 'maul') priority.unshift('hammer')
      const current = equipmentManager.getSlot('leftHand')?.unique
      const legacy = priority.find(id => id !== weapon && id !== current && rekindle.weapons.includes(id)) ?? null
      const hunt = rekindle.hunts[plan.secondHunt ? 1 : 0]?.id ?? null
      const shortcut = plan.shortcut && rekindle.count >= 2
      const route = plan.fromFirst || rekindle.count + 1 === plan.restarts ? plan.route : null
      const { reward } = rekindle.preview()
      const balance = rekindle.embers
      const net = rekindle.start(journey, { legacy, hunt, shortcut, route })
      assert.ok(net > 0 && rekindle.embers === balance + net)
      assert.equal(net, reward)
      assert.equal(game.wave, shortcut ? 220 : 1)
      assert.equal(rekindle.route, route)
      // Reserve the entire second payout for the permanent unlock before
      // purchasing any more stat ranks. Never borrow from the third payout.
      const before = rekindle.embers
      if (plan.shortcut && rekindle.count === 2) {
        assert.ok(rekindle.buy('shortcut'))
        assert.equal(rekindle.getLevel('shortcut'), 1)
      }
      leg = {
        route, startWave: game.wave,
        skippedBosses: Math.floor((game.wave - 1) / 5),
        legacy, triggers: 0, hunt, shortcut, reward, shortcutCost: before - rekindle.embers, net,
        rewards: { essence: 0, tokens: 0, embers: 0 },
        tempers: [], scrapSpent: 0, rune: null, inscribed: null,
      }
      journeys.push(leg)
      started = performance.now()
      initialXp = totalXp()
      scrap = 0
      return net
    },
    review() {
      if (!leg) return
      if (rekindle.temperReady) {
        const before = game.scraps
        const kind = role === 'rogue' && !leg.tempers.length ? 'heal' : 'power'
        if (rekindle.temper(kind)) {
          leg.tempers.push({ wave: game.wave, kind })
          leg.scrapSpent += before - game.scraps
        }
      }
      if (rekindle.runeReady) {
        const rune = role === 'rogue' ? 'vigor' : 'might'
        if (rekindle.chooseRune(rune)) leg.rune = rune
      }
    },
    forged(item) {
      if (!leg?.rune || leg.inscribed || rekindle.rune) return
      assert.equal(item.kept, true)
      assert.equal(item.affix?.id, leg.rune)
      leg.inscribed = { wave: game.wave, slot: item.type, tier: item.tier, ...item.affix }
    },
    finish(completed) {
      if (!leg) return
      leg.completed = completed
      leg.levels = { ...rekindle.levels }
      leg.seconds = Math.round((performance.now() - started) / 1000)
      leg.clears = [...(rekindle.hunt?.clears ?? [])]
      leg.huntDone = rekindle.hunt?.done ?? false
      leg.marks = [...rekindle.marks]
      leg = null
    },
  }
}
