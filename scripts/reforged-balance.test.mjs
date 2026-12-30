import { test } from 'node:test'
import assert from 'node:assert/strict'
import { BALANCE, enemyStats, bossStats } from '../src/core/balance.js'
import { gameManager as game } from '../src/core/gameManager.js'
import { classManager as classes } from '../src/core/classManager.js'
import { skillTreeManager as skills } from '../src/core/skillTreeManager.js'
import { equipmentManager as gear } from '../src/items/equipmentManager.js'
import { generateUnique, generate, ARMOR_SLOTS } from '../src/items/itemData.js'
import { enemy, AFFIXES } from '../src/combat/enemy.js'
import { hero } from '../src/combat/hero.js'

test('Late growth curve preserves the first chapter and avoids exponential boss stats', () => {
  assert.deepEqual(bossStats(140), { hp: 2015, atk: 87 })
  for (const stats of [bossStats, enemyStats]) {
    let previous = stats(BALANCE.CURVE_BREAK)
    for (let wave = BALANCE.CURVE_BREAK + 1; wave <= 1200; wave++) {
      const next = stats(wave)
      assert.ok(next.hp >= previous.hp && next.hp < previous.hp * 1.025)
      assert.ok(next.atk >= previous.atk && next.atk <= Math.ceil(previous.atk * 1.02))
      previous = next
    }
  }
  assert.ok(bossStats(600).hp < 250000)
  assert.ok(bossStats(600).atk < 1200)
})

function clock(t) {
  t.mock.timers.enable({ apis: ['Date', 'setInterval', 'setTimeout'] })
  t.mock.method(performance, 'now', () => Date.now())
  t.after(() => enemy._stop())
}

test('regen has a finite budget even if an undergeared hero cannot outdamage each tick', (t) => {
  clock(t)
  const affix = AFFIXES.find((item) => item.id === 'regenerating')
  enemy._spawn(599, 'enemy', { hp: 1000, atk: 1 }, affix)
  for (let i = 0; i < 30; i++) {
    enemy.takeDamage(5)
    t.mock.timers.tick(1000)
  }
  assert.equal(enemy.hp, 1000)
  enemy.takeDamage(500)
  t.mock.timers.tick(10000)
  assert.equal(enemy.hp, 550)
})

test('automatic Warrior defenses plus Frost Hammer still expose the hero to boss hits', (t) => {
  clock(t)
  t.mock.method(Math, 'random', () => 0.99)
  gear.setClassManager(classes)
  classes.setHero(hero)
  classes.setEnemy(enemy)
  for (const type of ARMOR_SLOTS) gear.equip({ ...generate(type, 'S'), armorType: 'heavy' })
  gear.equip(generateUnique('hammer', 'S'))
  classes.selectClass('warrior')
  const nodes = skills.nodesForClass('warrior')
  skills.loadState({ levels: Object.fromEntries(nodes.map(([id, node]) => [id, node.maxLevel])) })
  hero.recalculateMaxHp()
  game.setWave(600)
  enemy.start()
  assert.equal(enemy.attackInterval, 2200)
  let hits = 0
  const off = game.on('combatHit', ({ side }) => {
    if (enemy.isBoss && side === 'hero') hits++
  })
  t.after(off)
  // Let the boss swing without killing it first. No hard fight timeout in game.
  setInterval(() => {
    for (const [id] of nodes) classes.activateSkill(id)
  }, 180)
  for (let elapsed = 0; elapsed < 120000 && !hits; elapsed += 20) t.mock.timers.tick(20)
  assert.ok(hits > 0)
  enemy._spawn(599, 'enemy', enemyStats(599))
  assert.equal(enemy.attackInterval, 2800)
})
