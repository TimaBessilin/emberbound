#!/usr/bin/env node
// node scripts/road-reforged.mjs [warrior|rogue|deathknight] [seed] [weapon|ordinary] [--once|--twice|--direct|--legacy] [--iron|--hollow|--blood] [--from-first] [--shortcut] [--prepare=0] [--rescue] [--summit] [--json]
// --direct skips Rekindle. --once takes a single prestige at 330. --rescue spends excess points
// on offense until a boss loss, then refunds and redistributes them.
// --legacy uses all three restarts, imprints, tempers and hunts. --iron,
// --hollow and --blood choose the final road, or every return if paired
// with --from-first. Independently, --shortcut spends
// the second reward on permanent wave 220 access for later journeys.
// --prepare=N takes up to four extra restarts at wave 650 before the summit.
// Add --second-hunt to select the alternate contract.
// One fresh game per process. Only wait times advance, all items and funds
// come from actual encounters and forge rolls. Menu time is excluded.
import assert from 'node:assert/strict'
import { parseArgs } from 'node:util'
import { LAST_WAVE, REKINDLE_WAVE } from '../src/core/balance.js'
import { gameManager as game } from '../src/core/gameManager.js'
import { classManager as classes } from '../src/core/classManager.js'
import { heroLevelManager as levels } from '../src/core/heroLevelManager.js'
import { skillTreeManager as skills } from '../src/core/skillTreeManager.js'
import { tokenTreeManager as talents, TOKEN_TREE } from '../src/core/tokenTreeManager.js'
import { upgradeManager as upgrades } from '../src/core/upgradeManager.js'
import { prng, seedPrng } from '../src/core/prng.js'
import { equipmentManager as gear } from '../src/items/equipmentManager.js'
import { CLASS_ARMOR_TYPE, UNIQUE_ITEMS, generateUnique } from '../src/items/itemData.js'
import { enemy } from '../src/combat/enemy.js'
import { bossNameForWave } from '../src/combat/bossMechanics.js'
import { hero } from '../src/combat/hero.js'
import { heroAutoAttack as strikes } from '../src/combat/heroAutoAttack.js'
import { rekindle } from '../src/core/reforgeJourney.js'

import { questManager as quests } from '../src/quests/questManager.js'
import { journey } from '../src/core/saveManager.js'
import { itemBox as box } from '../src/items/itemBox.js'
import { canOrder, forgeOrder, forgeRandom, shouldDiscard } from '../src/items/forgeService.js'
import { blueprints } from '../src/core/blueprints.js'
import { ENCHANTMENTS, ENCHANT_COST, applyEnchantment } from '../src/items/enchantmentData.js'

import { installClock } from './virtual-clock.mjs'
import { planJourney, rekindleRoute, strategyOptions } from './rekindle-route.mjs'

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { ...strategyOptions, json: { type: 'boolean' }, rescue: { type: 'boolean' }, summit: { type: 'boolean' } },
})
const [role = 'warrior', seed = '1', weapon = 'daggers'] = positionals
const finish = values.summit ? LAST_WAVE : 600
const plan = planJourney(values)
assert.ok(!plan.extra || values.summit, 'Extra restarts require --summit')
const route = [...[REKINDLE_WAVE, 410, 490].slice(0, plan.restarts), ...Array(plan.extra).fill(650), finish]
assert.ok(Object.hasOwn(CLASS_ARMOR_TYPE, role) && Number.isInteger(+seed) && +seed >= 0 && +seed <= 0xffffffff)
const recipe = weapon === 'ordinary' ? 'leftHand' : weapon
if (weapon !== 'ordinary') assert.equal(UNIQUE_ITEMS[weapon]?.type, 'leftHand')
const weaponId = (item) => item ? (item.unique || 'ordinary') : null
const advance = installClock()
const path = plan.strategy ? rekindleRoute(plan, role, weapon) : null
const now = () => performance.now()
seedPrng(+seed)
Math.random = prng
const target = CLASS_ARMOR_TYPE[role]
const nodes = skills.nodesForClass(role)
const milestones = []
const losses = {}
const encounters = {}
let firstEquipped = null
let targetKills = 0
let lastVictory = null
let nextReview = 0
let failures = 0
let clears = 0
let unlocked = 0
let firstMaxTalents = null
let respecWave = null
let earnedEmbers = 0
let earnedTokens = 0
let elapsed = 0

gear.setClassManager(classes)
classes.setEnemy(enemy)
classes.setHero(hero)
classes.init(game)
strikes.setEnemy(enemy)
quests.init()
classes.on('classChanged', () => {
  gear.recalculateBonuses()
  hero.recalculateMaxHp()
})
game.on('enemySpawned', () => {
  if (!enemy.isBoss) return
  const boss = encounters[enemy.name] ??= { attempts: 0, wins: 0, moves: {} }
  boss.attempts++
  // A death before a route was chosen says nothing about that route's difficulty.
  if (rekindle.count === plan.restarts) boss.finalAttempts = (boss.finalAttempts || 0) + 1
})
enemy.on('attack', (_, move) => {
  if (!enemy.isBoss) return
  const { moves } = encounters[enemy.name]
  const label = move?.label || 'Attack'
  moves[label] = (moves[label] || 0) + 1
})
function recordLoss(wave) {
  failures++
  if (rekindle.count === plan.restarts) {
    const boss = encounters[bossNameForWave(wave)]
    boss.finalDefeats = (boss.finalDefeats || 0) + 1
  }
  losses[wave] = (losses[wave] || 0) + 1
}
game.on('bossFailed', recordLoss)
game.on('bossDefeated', (wave) => {
  clears++
  encounters[enemy.name].wins++
  const blade = gear.getSlot('leftHand')
  lastVictory = { wave, role: classes.selectedClass, weapon: weaponId(blade), tier: blade.tier }
  if (lastVictory.weapon === weapon && lastVictory.role === role) targetKills++
})
hero.recalculateMaxHp()
enemy.start()
strikes.start()
hero.startRegenTick()
setInterval(() => {
  if (!classes.selectedClass || enemy.hp <= 0) return
  for (const [id] of nodes) {
    if (skills.getLevel(id) && !classes.getSkillCooldownRemaining(id)) classes.activateSkill(id)
  }
}, 180)

function equip(item) {
  const previous = gear.equip(item)
  if (previous) box.keep(previous)
  game.fireEquipChanged()
  hero.recalculateMaxHp()
  if (item.type === 'leftHand' && weaponId(item) === weapon && !firstEquipped) {
    firstEquipped = { journey: rekindle.count + 1, wave: game.wave }
  }
}

setInterval(() => {
  if (journey.lesson < 2 || !game.spendScrap()) return
  const item = forgeRandom()
  path?.forged(item)
  if (!shouldDiscard(item)) box.add(item)
  game.fireItemForged()
}, 2000)

for (const id of ['emberblade', 'thornmail']) {
  advance(now() + 15000, () => game.scraps > 0)
  assert.ok(game.spendScrap())
  blueprints.teach(id)
  equip(generateUnique(id))
  game.fireItemForged()
  journey.lesson++
}

// Use the highest matching armor in each slot. A class piece outranks
// other sets. Late runes trade some defense for extra attack or HP.
function score(item) {
  if (!item) return 0
  const match = item.armorType === target ? 100 : 0
  const rune =
    item.affix?.id === 'vigor' ? item.affix.value : item.affix?.id === 'might' ? item.affix.value * 2 : 0
  return match + rune + item.value
}

function preferred(item, current) {
  // Fight with available drops until the chosen weapon exists. Never trade
  // it for an unrelated S weapon just because its attack number is larger.
  if (item.type === 'leftHand' && weaponId(item) !== weaponId(current)) {
    if (weaponId(current) === weapon) return false
    if (weaponId(item) === weapon) return true
  }
  return score(item) > score(current)
}

function review() {
  path?.review()
  // One paid order per review. A late blueprint has to drop first.
  const currentWeapon = gear.getSlot('leftHand')
  const seeking = weaponId(currentWeapon) !== weapon || currentWeapon.tier !== 'S'
  const order = game.forgeLevel >= 4 && seeking && canOrder(recipe) ? forgeOrder(recipe) : null
  if (order) {
    path?.forged(order)
    box.keep(order)
    game.fireItemForged()
  }
  const picks = new Map()
  for (const item of box.getAll()) {
    const current = picks.get(item.type) || gear.getSlot(item.type)
    if (preferred(item, current)) picks.set(item.type, item)
  }
  for (const item of picks.values()) {
    assert.ok(box.remove(item))
    equip(item)
  }
  if (!classes.selectedClass && gear.canUseClass(role)) {
    classes.selectClass(role)
    unlocked = game.wave
  }
  const blade = gear.getSlot('leftHand')
  if (game.forgeLevel >= 10 && blade?.tier === 'S' && !blade.enchantment && game.spendScrap(ENCHANT_COST)) {
    gear.equip(applyEnchantment(blade, Object.keys(ENCHANTMENTS)[Math.floor(Math.random() * 3)]))
    game.fireEquipChanged()
  }
}

const order = [
  'blade',
  'ironSkin',
  'swift',
  'blade',
  'bulwark',
  'swift',
  'critEdge',
  'berserk',
  'bloodthirst',
  'bloodthirst',
  'restoration',
  'vampiric',
  'vampiric',
  'berserk',
  'bulwark',
]
function invest() {
  const bank = game.tokens
  for (const q of quests.getActiveQuests()) if (q.claimable) quests.claim(q.chainIdx)
  earnedTokens += game.tokens - bank
  while (order.length && talents.buy(order[0])) order.shift()
  if (!order.length) {
    for (const id of Object.keys(TOKEN_TREE)) talents.buy(id)
    if (!firstMaxTalents && Object.keys(TOKEN_TREE).every((id) => talents.isMaxed(id))) {
      firstMaxTalents = [rekindle.count + 1, game.wave]
    }
  }
  while (game.forgeLevel < 20 && game.essence >= game.forgeUpgradeCost) {
    assert.ok(game.purchaseForgeUpgrade())
  }
  if (game.forgeLevel >= 20) {
    for (const id of ['attackSpeed', 'heroHp', 'flatDamage', 'xpBonus', 'regenRate']) {
      if (upgrades.canBuy(id, game.essence)) {
        game.spendEssence(upgrades.getCost(id))
        upgrades.buy(id)
      }
    }
    if (classes.selectedClass) {
      for (const [id] of nodes) skills.buy(id)
      if (nodes.every(([id]) => skills.isMaxed(id))) game.purchaseForgeUpgrade()
    }
  }
  if (values.rescue && failures && !respecWave && levels.spentPoints) {
    respecWave = game.wave
    levels.respec()
  }
  const offense = values.rescue && !respecWave
  while (levels.statPoints > 0) {
    const { quickness, vitality, power } = levels.stats
    const interval =
      1500 -
      upgrades.getEffect('attackSpeed') -
      talents.getAttackSpeedBonus() -
      gear.attackSpeedBonus -
      classes.getAttackSpeedBonus() -
      quickness * 60
    const speed = interval > 300 && quickness <= power + vitality + 1
    levels.allocateStat(speed ? 'quickness' : !offense && vitality <= power ? 'vitality' : 'power')
  }
  hero.recalculateMaxHp()
}

function record(result) {
  milestones.push({
    journey: rekindle.count + 1,
    result,
    wave: game.wave,
    level: levels.level,
    stats: Object.values(levels.stats).join('/'),
    hp: hero.maxHp,
    forge: game.forgeLevel,
    tokens: earnedTokens,
    class: classes.selectedClass,
    pieces: gear.countArmorType(target),
    weapon: gear.getSlot('leftHand').name,
    wipes: failures,
    cleared: clears,
    seconds: Math.round(now() / 1000),
    legSeconds: Math.round((now() - elapsed) / 1000),
  })
  elapsed = now()
}

// Check gear and spend points at most once every 20 seconds on the march,
// plus one visit per actual defeat. No menu actions during boss fights. A stop
// is a budget limit for this strategy, not a claim that a gate is impossible.
function leg(goal) {
  const stop = now() + 7200000
  let retries = 0
  while (game.wave <= goal && !game.atSummit) {
    if (now() >= stop) return 'journey timeout'
    if (retries >= 8) return 'retry limit'
    if (game.farmMode.active) {
      advance(Math.min(stop, now() + 12000 + 1300 * retries))
      if (now() >= stop) return 'journey timeout'
      retries++
    }
    if (!enemy.isBoss && (game.farmMode.active || now() >= nextReview)) {
      review()
      invest()
      nextReview = now() + 20000
    }
    if (game.farmMode.active) assert.ok(enemy.challengeBoss())
    if (!enemy.isBoss) advance(Math.min(stop, nextReview), () => enemy.isBoss)
    if (!enemy.isBoss) continue
    advance(Math.min(stop, now() + 300000), () => !enemy.isBoss)
    if (enemy.isBoss) return now() >= stop ? 'journey timeout' : 'boss timeout'
    if (!game.farmMode.active) {
      retries = 0
      if (goal === finish && game.wave === 651) record('entered Abyss')
    }
  }
  return null
}

let stopped
for (const goal of route) {
  stopped = leg(goal)
  record(stopped || 'cleared ' + goal)
  path?.finish(!stopped)
  if (path && rekindle.count) earnedEmbers += path.journeys.at(-1).rewards.embers
  if (stopped || goal === finish) break
  assert.ok(!enemy.isBoss)
  const embers = path ? path.start(journey) : rekindle.start(journey)
  assert.ok(embers > 0)
  earnedEmbers += embers
  classes.resetRun()
  hero.recalculateMaxHp()
  enemy.start()
  strikes.start()
  for (let i = 1; i <= 5; i++) {
    for (const perk of ['heart', 'might', 'mastery']) {
      if (rekindle.getLevel(perk) < i && !rekindle.buy(perk)) break
    }
  }
  hero.recalculateMaxHp()
}

const cleared = !stopped && lastVictory?.wave === finish && (finish === LAST_WAVE ? game.atSummit : game.wave > finish)
const success = cleared && lastVictory.role === role && lastVictory.weapon === weapon
if (!values.json) console.table(milestones)
console.log(
  JSON.stringify({
    role,
    seed: +seed,
    weapon,
    route,
    strategy: path?.strategy,
    journeys: path?.journeys,
    success,
    cleared,
    stopped: stopped || (!success ? 'target build not used' : null),
    firstEquipped,
    targetKills,
    lastVictory,
    losses,
    encounters,
    milestones: values.json ? milestones : undefined,
    unlocked,
    firstMaxTalents,
    earnedTokens,
    earnedEmbers,
    levels: rekindle.levels,
    respecWave,
    failures,
    clears,
    wave: game.wave,
    seconds: Math.round(now() / 1000),
  })
)
if (!success) process.exitCode = 1
