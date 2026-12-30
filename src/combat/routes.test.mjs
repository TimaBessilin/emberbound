import { beforeEach, test } from 'node:test'
import assert from 'node:assert/strict'
import { gameManager as game } from '../core/gameManager.js'
import { classManager as classes } from '../core/classManager.js'
import { BLOOD_REWARD, rekindle } from '../core/reforgeJourney.js'
import { bestiary } from '../core/bestiary.js'
import { bestiaryView, selectFoe, study } from '../ui/bestiary.js'
import { bossStats, enemyStats, LAST_WAVE } from '../core/balance.js'
import { equipmentManager as gear } from '../items/equipmentManager.js'
import { generateUnique } from '../items/itemData.js'
import { BLOOD_MOVES, BOSS_NAMES, bossNameForWave, createBossMechanics } from './bossMechanics.js'
import { hero } from './hero.js'
import { heroAutoAttack as attack } from './heroAutoAttack.js'
import { enemy, AFFIXES } from './enemy.js'

beforeEach(t => {
  t.mock.timers.enable({ apis: ['setInterval', 'setTimeout'] })
  t.mock.method(Math, 'random', () => 0.99)
  t.after(() => enemy._stop())
  game.failedBosses.clear()
  game.exitFarmMode()
  game.setWave(1)
  Object.assign(game, { essence: 0, maxWave: 1, roadCleared: false })
  gear.setClassManager(classes)
  gear.clearAll()
  classes.resetRun()
  classes.setEnemy(enemy)
  classes.setHero(hero)
  attack.setEnemy(enemy)
  hero.recalculateMaxHp()
  hero.restore()
  rekindle.loadState()
})

test('Iron Road boosts mob, affix and boss attacks once, then leaves a farm encounter untouched on exit', () => {
  rekindle.loadState({ count: 1, route: 'iron' })
  game.setWave(220)
  game.maxWave = 220
  enemy.start()
  assert.equal(enemy.attack, Math.round(bossStats(220).atk * 1.4))
  assert.equal(enemy.gateStats(220).atk, enemy.attack)
  assert.equal(enemy.maxHp, bossStats(220).hp)
  hero.die()
  assert.ok(game.farmMode.active)
  assert.equal(enemy.wave, 219)
  const stats = enemyStats(219)
  assert.equal(enemy.attack, Math.round(stats.atk * 1.4))
  const rage = AFFIXES.find(a => a.id === 'enraged')
  enemy._spawn(219, 'enemy', stats, rage)
  const enraged = Math.round(stats.atk * 1.5)
  assert.equal(enemy.attack, Math.round(enraged * 1.4))
  enemy.takeDamage(1)
  const state = () => [enemy.encounterId, enemy.hp, enemy._timer, enemy.affix]
  const before = state()
  assert.ok(rekindle.leaveRoute())
  enemy.refreshAttack()
  assert.equal(enemy.attack, enraged)
  assert.deepEqual(state(), before)
  assert.ok(enemy.challengeBoss())
  assert.equal(enemy.attack, bossStats(220).atk)
})

test('Iron pays exactly 30% extra across small boss payouts and a reload', t => {
  const amounts = []
  t.after(game.on('bossDefeated', (_, essence) => amounts.push(essence)))
  rekindle.loadState({ count: 1, route: 'iron' })
  for (let wave = 5; wave <= 50; wave += 5) {
    game.setWave(wave)
    enemy.start()
    enemy.takeDamage(1e6)
    rekindle.loadState(rekindle.getSerializableState())
  }
  assert.equal(game.essence, 39)
  assert.deepEqual(amounts, [2, 3, 2, 4, 4, 4, 4, 5, 5, 6])
  assert.equal(rekindle.ironRemainder, 0)
})

test('Hollow halves combat healing including odd ticks, rally and lifesteal but restores fully between fights', t => {
  rekindle.loadState({ count: 1, route: 'hollow' })
  assert.equal(hero.healingMultiplier, 0.5)
  hero.hp = 1
  hero.heal(1)
  assert.equal(hero.hp, 1)
  hero.heal(1)
  assert.equal(hero.hp, 2)
  classes._activateRallyingCry(1)
  assert.equal(hero.hp, 8)
  gear.equip(generateUnique('bloodaxe', 'S'))
  enemy.spawnBoss(330)
  attack._tick()
  assert.equal(hero.hp, 10)
  attack._tick()
  assert.equal(hero.hp, 13)
  gear.hpRegenBonus = 3
  hero.startRegenTick()
  t.mock.timers.tick(1000)
  assert.equal(hero.hp, 14)
  hero.restore()
  hero.hp = 1
  hero.heal(1)
  assert.equal(hero.hp, 1)
  enemy.takeDamage(1e8)
  assert.equal(hero.hp, hero.maxHp)
  assert.ok(rekindle.leaveRoute())
  hero.hp = 1
  hero.heal(3)
  assert.equal(hero.hp, 4)
})

test('Blood Road uses the advertised move, damage forecast and hunt deadline on every gate', () => {
  assert.deepEqual(Object.keys(BLOOD_MOVES), BOSS_NAMES)
  for (let wave = 5; wave <= LAST_WAVE; wave += 5) {
    const blood = createBossMechanics(wave, true, true)
    const normal = createBossMechanics(wave, true)
    const attack = bossStats(wave).atk
    for (let turn = 0; turn < 6; turn++) {
      const move = blood.preview
      assert.equal(move.blood, BLOOD_MOVES[bossNameForWave(wave)])
      assert.equal(normal.preview.blood, null)
      assert.deepEqual(move, blood.preview)
      assert.equal(blood.strike(attack), Math.round(attack * move.multiplier))
      normal.strike(attack)
      assert.equal(blood.missed, normal.missed)
    }
  }
})

test('Mob rush builds up to four guards and eight hits drive one back before contact', () => {
  const king = createBossMechanics(845, false, true)
  const first = king.strike(100)
  assert.equal(king.preview.label, 'Mob rush')
  assert.ok(king.preview.multiplier * 100 > first)
  for (let i = 0; i < 8; i++) king.receive(1, i % 2 ? 'normal' : 'burn')
  assert.equal(king.preview.label, 'Jab')
  assert.equal(king.strike(100), first)
  for (let i = 0; i < 7; i++) king.strike(100)
  assert.equal(king.preview.phase, '4/4 guards')
  for (let i = 0; i < 8; i++) king.receive(1, 'spirit')
  assert.equal(king.preview.phase, '3/4 guards')
})

test('Riposte counts weapon hits only, resets on a swing and preserves the guard break objective', () => {
  const knight = createBossMechanics(850, true, true)
  for (let i = 0; i < 5; i++) knight.receive(1, 'normal')
  for (const kind of ['burn', 'reflect', 'drain', 'spirit']) knight.receive(1, kind)
  assert.equal(knight.preview.label, 'Shield bash')
  assert.equal(knight.preview.phase, '5/6 hits')
  knight.receive(1, 'frost')
  assert.equal(knight.preview.label, 'Riposte')
  const before = knight.preview.multiplier
  knight.receive(10, 'crit')
  assert.ok(knight.preview.multiplier < before)
  const after = knight.preview.multiplier
  assert.equal(knight.strike(100), Math.round(100 * after))
  assert.equal(knight.missed, false)
  assert.equal(knight.preview.label, 'Blade sweep')
})

test('Stone graft heals the armored troll on contact, never on a shattered swing', t => {
  rekindle.loadState({ count: 1, route: 'blood' })
  game.setWave(855)
  enemy.start()
  t.mock.method(hero, 'takeDamage', () => 0)
  enemy.takeDamage(Math.floor(enemy.hp / 2))
  const damaged = enemy.hp
  const graft = enemy.mechanics.regeneration
  assert.ok(graft > 0)
  assert.equal(enemy.mechanics.preview.label, 'Stone graft')
  t.mock.timers.tick(enemy.attackInterval)
  assert.equal(enemy.hp, damaged + Math.round(enemy.maxHp * graft))
  for (let i = 0; i < 16; i++) enemy.takeDamage(1, 'burn')
  const broken = enemy.hp
  assert.equal(enemy.mechanics.preview.label, 'Stumble')
  t.mock.timers.tick(enemy.attackInterval)
  assert.equal(enemy.hp, broken)
  for (let i = 0; i < 40; i++) t.mock.timers.tick(enemy.attackInterval)
  assert.equal(enemy.hp, broken - Math.round(enemy.maxHp * graft) + Math.floor(enemy.maxHp / 5))

  assert.equal(enemy.mechanics.regeneration, 0)
  const hunted = createBossMechanics(255, true, true)
  for (let i = 0; i < 4; i++) hunted.receive(10, 'normal', 1000, 1000, 'maul')
  assert.equal(hunted.preview.phase, '1/9 plates')
  hunted.receive(1, 'burn')
  assert.equal(hunted.regeneration, 0)
  hunted.strike(100)
  assert.equal(hunted.missed, false)
})

test('Wind shear lasts the whole flight until frost grounds the Wyvern, indirect hits bypass it', () => {
  const wyvern = createBossMechanics(860, true, true)
  for (let i = 0; i < 9; i++) assert.ok(wyvern.receive(60, i % 2 ? 'normal' : 'crit') < 60)
  for (const kind of ['burn', 'reflect', 'drain', 'spirit']) assert.equal(wyvern.receive(60, kind), 60)
  assert.equal(wyvern.receive(60, 'frost'), 60)
  assert.equal(wyvern.receive(60, 'normal'), 60)
  assert.equal(wyvern.preview.phase, 'Grounded')
  wyvern.strike(100)
  assert.equal(wyvern.receive(60, 'normal'), 69)
  wyvern.strike(100)
  assert.equal(wyvern.preview.label, 'Wind shear')
  assert.equal(wyvern.receive(60, 'crit', 1000, 1000, 'hammer'), 60)
  wyvern.strike(100)
  assert.equal(wyvern.missed, false)
})

test('Wind shear reduces the steel hit without reducing the Emberblade burn', t => {
  rekindle.loadState({ count: 1, route: 'blood' })
  gear.equip(generateUnique('emberblade', 'S'))
  game.setWave(860)
  enemy.start()
  const initial = enemy.hp
  const strike = attack._rawDamage
  attack._tick()
  const airborne = enemy.hp
  assert.ok(airborne < initial && airborne > initial - strike)
  t.mock.timers.tick(600)
  assert.equal(airborne - enemy.hp, Math.round(strike / 4))
})

test('Soul siphon transfers only real healing, responds to seals and stops on defeat', () => {
  rekindle.loadState({ count: 1, route: 'blood' })
  game.setWave(865)
  enemy.start()
  enemy.takeDamage(500)
  const initial = enemy.hp
  const fraction = enemy.mechanics.siphon
  assert.ok(fraction > 0 && fraction < 1)
  hero.heal(1000)
  assert.equal(enemy.hp, initial)
  hero.hp -= 30
  const before = hero.hp
  const projected = hero.projectedHeal(1000)
  assert.equal(enemy.hp, initial)
  hero.heal(1000)
  assert.equal(enemy.hp, initial + Math.floor(30 * fraction))
  assert.equal(hero.hp - before, projected)
  assert.equal(enemy.hp - initial + hero.hp - before, 30)
  enemy.takeDamage(1, 'burn')
  assert.ok(enemy.mechanics.siphon < fraction)
  enemy.takeDamage(1, 'reflect')
  enemy.takeDamage(1, 'burn')
  assert.equal(enemy.mechanics.siphon, 0)
  hero.heal(1000)
  assert.equal(hero.hp, hero.maxHp)
  hero.die()
  assert.equal(hero.siphonTarget, null)
  hero.hp = 1
  hero.heal(10)
  assert.equal(hero.hp, 11)
})

test('the Lord cannot take more than missing HP or the remaining recovery budget', () => {
  rekindle.loadState({ count: 1, route: 'blood' })
  game.setWave(865)
  enemy.start()
  hero.hp -= 30
  enemy.takeDamage(1)
  hero.heal(30)
  assert.equal(enemy.hp, enemy.maxHp)
  assert.equal(hero.hp, hero.maxHp - 1)
  enemy.takeDamage(enemy.maxHp / 2)
  enemy.recover(enemy.recoveryLimit - 1)
  const hp = enemy.hp
  hero.hp = hero.maxHp - 30
  hero.heal(30)
  assert.equal(enemy.hp, hp + 1)
  assert.equal(hero.hp, hero.maxHp - 1)
  assert.equal(enemy.mechanics.siphon, 0)
  assert.equal(enemy.mechanics.preview.label, 'Grave touch')
})

test('Cinder fury begins exactly at half HP and caps after six more swings, breath is still interruptible', () => {
  const dragon = createBossMechanics(900, false, true)
  dragon.receive(499, 'normal', 1000, 1000)
  assert.equal(dragon.preview.label, 'Dragon breath')
  dragon.receive(1, 'normal', 501, 1000)
  assert.equal(dragon.preview.label, 'Cinder fury')
  assert.equal(dragon.preview.phase, 'Disrupted')
  dragon.strike(100)
  const tail = dragon.strike(100)
  const breath = dragon.preview.multiplier
  dragon.receive(20, 'normal', 500, 1000, 'spear')
  assert.ok(dragon.preview.multiplier < breath)
  dragon.strike(100)
  assert.ok(dragon.strike(100) > tail)
  for (let i = 0; i < 4; i++) dragon.strike(100)
  const capped = dragon.strike(100)
  assert.ok(capped > 100 * breath)
  dragon.strike(100)
  assert.equal(dragon.strike(100), capped)
})

test('the final Blood dragon pays the bonus once, even after a loss, reload and return', t => {
  const payouts = []
  t.after(game.on('bossDefeated', () => payouts.push(rekindle.embers)))
  rekindle.loadState({ count: 1, route: 'blood', embers: 2 })
  game.maxWave = LAST_WAVE
  game.setWave(LAST_WAVE)
  enemy.start()
  assert.equal(enemy.mechanics.preview.blood.name, BLOOD_MOVES['Ancient Dragon'].name)
  hero.die()
  assert.equal(rekindle.embers, 2)
  assert.ok(enemy.challengeBoss())
  enemy.takeDamage(1e9)
  assert.equal(rekindle.embers, 2 + BLOOD_REWARD)
  rekindle.loadState(rekindle.getSerializableState())
  assert.ok(enemy.travelToWave(LAST_WAVE))
  assert.equal(enemy.isBoss, false)
  assert.equal(rekindle.completeRoute(LAST_WAVE), false)
  assert.deepEqual(payouts, [2 + BLOOD_REWARD])
})

test('the field guide hides future moves, then forecasts actual Blood and Iron damage independently', () => {
  bestiary.loadState()
  bestiary.observe(30)
  selectFoe(undefined, 'Ancient Dragon')
  assert.doesNotMatch(bestiaryView(), /Cinder fury/)
  rekindle.loadState({ count: 1, route: 'iron' })
  assert.match(bestiaryView(), /Cinder fury/)
  assert.doesNotMatch(bestiaryView(), /Preview Cinder fury/)
  assert.match(bestiaryView(), new RegExp('Iron ' + Math.round(bossStats(30).atk * 1.4) + ' ATK'))
  rekindle.loadState({ count: 1, route: 'blood' })
  assert.match(bestiaryView(), /Preview Cinder fury/)
  for (let wave = 5; wave <= LAST_WAVE; wave += 5) {
    for (const route of ['blood', 'iron', null]) {
      const page = study(wave, route)
      const boss = createBossMechanics(wave, false, route === 'blood')
      const atk = Math.round(bossStats(wave).atk * (route === 'iron' ? 1.4 : 1))
      if (route === 'blood') {
        assert.ok(page.moves.some(move => move.label === boss.preview.blood.name))
      }
      // A passive hero, then a flurry that pushes the dragon into phase two.
      for (let swing = 0; swing < 20; swing++) {
        if (swing >= 8) {
          for (let i = 0; i < 6; i++) boss.receive(1, 'normal', 490, 1000)
        }
        const move = page.moves.find(m => m.label === boss.preview.label)
        const power = boss.strike(atk)
        assert.ok(move.min <= power && power <= move.max, wave + ' ' + move.label + ' ' + power)
      }
    }
  }
})
