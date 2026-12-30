#!/usr/bin/env node
// node scripts/reforged-sim.mjs [--full]
// Seeded late-game encounter probes. Each loadout starts in a fresh process.
// These are explicit checkpoints, not estimates of the time to earn a build.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { gameManager as game } from '../src/core/gameManager.js'
import { classManager as classes } from '../src/core/classManager.js'
import { heroLevelManager as levels } from '../src/core/heroLevelManager.js'
import { skillTreeManager as skills } from '../src/core/skillTreeManager.js'
import { tokenTreeManager as talents, TOKEN_TREE } from '../src/core/tokenTreeManager.js'
import { upgradeManager as upgrades, UPGRADES } from '../src/core/upgradeManager.js'
import { prng, seedPrng } from '../src/core/prng.js'
import { equipmentManager as gear } from '../src/items/equipmentManager.js'
import {
  ARMOR_SLOTS,
  CLASS_ARMOR_TYPE,
  UNIQUE_ITEMS,
  generate,
  generateUnique,
} from '../src/items/itemData.js'
import { enemy } from '../src/combat/enemy.js'
import { hero } from '../src/combat/hero.js'
import { heroAutoAttack as strikes } from '../src/combat/heroAutoAttack.js'
import { rekindle } from '../src/core/reforgeJourney.js'

import { installClock } from './virtual-clock.mjs'

function probe(wave, rank, role, weapon, count, mixed) {
  const advance = installClock()
  Math.random = prng
  seedPrng(2026)
  const late = wave >= 600
  const points = late ? 44 : 29
  const vitality = late ? 18 : 10
  const speedBonus = role === 'rogue' ? 240 : mixed && role === 'deathknight' ? 90 : 0
  const quickness = Math.ceil((700 - speedBonus + (weapon === 'maul' ? 100 : 0)) / 60)
  const power = points - vitality - quickness
  levels.loadState({ level: points + 1, stats: { power, vitality, quickness } })
  rekindle.loadState({
    count: rank * 2,
    embers: 0,
    bestWave: wave,
    levels: { might: rank, heart: rank, mastery: rank, forge: 0, runes: 0 },
  })
  upgrades.loadState(Object.fromEntries(Object.entries(UPGRADES).map(([id, n]) => [id, n.maxLevel])))
  talents.loadState({
    levels: late
      ? Object.fromEntries(Object.entries(TOKEN_TREE).map(([id, n]) => [id, n.maxLevel]))
      : { blade: 3, ironSkin: 3, swift: 2, critEdge: 2, bulwark: 2, berserk: 2, bloodthirst: 1 },
  })
  gear.setClassManager(classes)
  classes.setEnemy(enemy)
  classes.setHero(hero)
  classes.init(game)
  strikes.setEnemy(enemy)
  classes.on('classChanged', () => {
    gear.recalculateBonuses()
    hero.recalculateMaxHp()
  })
  const secondary = role === 'deathknight' ? 'light' : 'death'
  for (const [i, type] of ARMOR_SLOTS.entries()) {
    const armorType = mixed && i > 1 ? secondary : CLASS_ARMOR_TYPE[role]
    gear.equip({ ...generate(type, 'S'), armorType, value: 40, baseValue: 40 })
  }
  gear.equip({ ...generate('rightHand', 'S'), value: 40, baseValue: 40 })
  gear.equip({ ...generate('ring', 'S'), value: 16, baseValue: 16 })
  gear.equip(generateUnique(weapon, 'S'))
  classes.selectClass(role)
  assert.equal(classes.selectedClass, role)
  const nodes = skills.nodesForClass(role)
  skills.loadState({ levels: Object.fromEntries(nodes.map(([id, n]) => [id, n.maxLevel])) })
  hero.recalculateMaxHp()
  hero.startRegenTick()
  strikes.start()
  setInterval(() => {
    if (enemy.hp <= 0) return
    for (const [id] of nodes) if (!classes.getSkillCooldownRemaining(id)) classes.activateSkill(id)
  }, 180)

  let wins = 0,
    touched = 0,
    hits = 0
  const times = []
  game.on('combatHit', ({ side }) => {
    if (enemy.isBoss && side === 'hero') hits++
  })
  game.maxWave = wave
  game.forgeLevel = 20
  for (let i = 0; i < count; i++) {
    // Start each attempt in the real pre-boss farm. Keep charges, summons
    // and cooldowns rolling between retries, as they do in the browser.
    seedPrng(1001 + i)
    game.roadCleared = false
    game.setWave(wave)
    game.enterFarmMode(wave)
    enemy.start()
    advance(performance.now() + 1000 + ((i * 1373) % 23000))
    assert.ok(enemy.challengeBoss())
    hits = 0
    const start = performance.now()
    advance(start + 300000, () => !enemy.isBoss)
    assert.ok(!enemy.isBoss, 'Unresolved encounter at wave ' + wave)
    if (hits) touched++
    if (game.wave > wave || game.atSummit) {
      wins++
      times.push((performance.now() - start) / 1000)
    } else assert.ok(game.farmMode.active)
  }
  const median = times.sort((a, b) => a - b)[Math.floor(wins / 2)]
  return {
    wave,
    rank,
    role,
    weapon,
    set: mixed ? '2+2' : '4',
    wins,
    count,
    touched,
    medianSec: median?.toFixed(1) ?? '-',
  }
}

if (process.argv[2] === '--probe') {
  const [, , , wave, rank, role, weapon, count, split] = process.argv
  console.log(JSON.stringify(probe(+wave, +rank, role, weapon, +count, split === 'mixed')))
} else {
  const full = process.argv.includes('--full')
  const results = []
  const weapons = Object.keys(UNIQUE_ITEMS).filter((id) => UNIQUE_ITEMS[id].type === 'leftHand')
  const checks = full
    ? [
        [330, 0],
        [330, 2],
        [600, 0],
        [600, 3],
        [600, 5],
      ]
    : [
        [330, 0],
        [600, 3],
      ]
  for (const [wave, rank] of checks) {
    for (const role of Object.keys(CLASS_ARMOR_TYPE)) {
      for (const weapon of weapons) {
        for (const split of full ? ['full', 'mixed'] : ['full']) {
          const row = JSON.parse(
            execFileSync(
              process.execPath,
              [
                process.argv[1],
                '--probe',
                String(wave),
                String(rank),
                role,
                weapon,
                full ? '60' : '12',
                split,
              ],
              { encoding: 'utf8' }
            )
          )
          results.push(row)
        }
      }
    }
  }
  console.log(
    'Rank per combat upgrade. Touched counts attempts with at least one damaging hit. Median uses wins.'
  )
  console.table(results)
}
