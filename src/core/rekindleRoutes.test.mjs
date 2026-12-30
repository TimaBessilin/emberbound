import { beforeEach, test } from 'node:test'
import assert from 'node:assert/strict'
import { gameManager as game } from './gameManager.js'
import { bestiary } from './bestiary.js'
import { blueprints } from './blueprints.js'
import { BLOOD_REWARD, HUNTS, rekindle } from './reforgeJourney.js'
import { enemy } from '../combat/enemy.js'
import { hero } from '../combat/hero.js'
import { bossNameForWave, createBossMechanics } from '../combat/bossMechanics.js'
import { bossStats } from './balance.js'
import { forgeOrder, forgeRandom, shouldDiscard } from '../items/forgeService.js'
import { presets } from '../items/presets.js'
import { equipmentManager as gear } from '../items/equipmentManager.js'
import { itemBox } from '../items/itemBox.js'
import { generateUnique } from '../items/itemData.js'
import { questManager as quests } from '../quests/questManager.js'
import { inscribe } from '../items/runes.js'

beforeEach(t => {
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval'] })
  t.after(() => enemy._stop())
  game.failedBosses.clear()
  game.exitFarmMode()
  game.setWave(331)
  gear.clearAll()
  itemBox.clearAll()
  presets.loadState()
  Object.assign(game, { maxWave: 331, roadCleared: false, scraps: 10, essence: 0 })
  rekindle.loadState()
  blueprints.loadState({ taught: ['emberblade', 'crown'] })
  bestiary.migrate(331)
})

function reload() {
  rekindle.loadState(JSON.parse(JSON.stringify(rekindle.getSerializableState())))
}

test('only learned weapons can be imprinted, gates and costs are enforced outside the UI', () => {
  assert.deepEqual(rekindle.weapons, ['emberblade'])
  for (const plan of [{ legacy: 'crown' }, { legacy: 'daggers' }, { hunt: 'lord' }, { shortcut: true }])
    assert.equal(rekindle.start({}, plan), 0)
  assert.equal(rekindle.count, 0)
  assert.equal(rekindle.start({}, { legacy: 'emberblade' }), 3)
  assert.equal(rekindle.temper('power'), false)
  game.maxWave = 90
  assert.equal(rekindle.temper('invalid'), false)
  assert.equal(rekindle.temper('power'), true)
  assert.equal(game.scraps, 0)
  reload()
  assert.equal(rekindle.temperReady, false)
  game.maxWave = 220
  assert.equal(rekindle.temper('heal'), false)
  game.addScraps(10)
  assert.equal(rekindle.temper('heal'), true)
  reload()
  assert.deepEqual(rekindle.tempers, ['power', 'heal'])
  assert.equal(rekindle.nextTemper, null)
  game.maxWave = 331
  assert.equal(rekindle.start({}, { shortcut: true }), 0)
  assert.equal(rekindle.start({}), 3)
  assert.equal(rekindle.legacy, null)
  assert.deepEqual(rekindle.tempers, [])
})

test('the contracts rotate in pairs and only offer previously beaten bosses', () => {
  const offered = []
  for (const count of [1, 2, 3]) {
    rekindle.loadState({ count })
    assert.equal(rekindle.hunts.length, 2)
    for (const target of rekindle.hunts) {
      offered.push(target.id)
      for (const wave of target.waves) assert.equal(bossNameForWave(wave), target.name)
    }
  }
  assert.equal(new Set(offered).size, 6)
  bestiary.loadState()
  bestiary.observe(30)
  assert.equal(rekindle.hunts.length, 0)
  bestiary.observe(30, true)
  assert.deepEqual(rekindle.hunts.map(t => t.id), ['dragon'])
})

test('six distinct deadlines, only on marked fights, stay failed through later cycles', () => {
  for (const hunt of HUNTS) {
    const wave = hunt.waves[0]
    const boss = createBossMechanics(wave, true)
    const normal = createBossMechanics(wave)
    const deadline = { king: 6, wyvern: 3, lord: 2 }[hunt.id] ?? 1
    for (let i = 1; i <= deadline + 3; i++) {
      boss.strike(20)
      normal.strike(20)
      assert.equal(boss.missed, i >= deadline, hunt.id)
      assert.equal(normal.missed, false)
    }
  }
  for (const [wave, kind, weapon, hits] of [
    [250, 'crit', null, 1], [255, 'normal', 'maul', 5], [260, 'frost', 'hammer', 1],
    [265, 'burn', null, 4], [270, 'normal', 'spear', 4],
  ]) {
    const boss = createBossMechanics(wave, true)
    for (let i = 0; i < hits; i++) boss.receive(1, kind, 100 - i, 100, weapon)
    for (let i = 0; i < 3; i++) boss.strike(20)
    assert.equal(boss.missed, false, String(wave))
  }
})

test('a failed hunt still clears the road, two distinct wins unlock one crest and rune', t => {
  rekindle.loadState({ count: 1 })
  assert.equal(rekindle.start({}, { hunt: 'lord' }), 3)
  function battle(wave, hits) {
    game.maxWave = wave
    game.setWave(wave)
    enemy.start()
    if (enemy.hunted) assert.ok(enemy.maxHp > bossStats(wave).hp)
    for (let i = 0; i < hits; i++) enemy.takeDamage(1, 'burn')
    enemy.mechanics.strike(1)
    enemy.mechanics.strike(1)
    enemy.takeDamage(1e9)
    assert.equal(game.wave, wave + 1)
  }
  battle(265, 3)
  assert.deepEqual(rekindle.hunt.clears, [])
  battle(295, 4)
  reload()
  battle(295, 4)
  assert.deepEqual(rekindle.hunt.clears, [295])
  battle(325, 4)
  reload()
  assert.equal(rekindle.hunt.done, true)
  assert.deepEqual(rekindle.marks, ['lord'])
  assert.equal(rekindle.recordHunt(265), false)
  assert.equal(rekindle.chooseRune('invalid'), false)
  game.maxWave = 331
  assert.equal(rekindle.start({}, { hunt: 'knight' }), 0)
  assert.equal(rekindle.start({}), 3)
  assert.equal(rekindle.chooseRune('vigor'), true)
  assert.equal(rekindle.chooseRune('haste'), false)
  reload()
  assert.equal(rekindle.rune, 'vigor')
  assert.equal(rekindle.hunts.length, 0)
  t.mock.method(game, 'rollForgeTier', () => 'B')
  forgeOrder('random')
  inscribe({ tier: 'S' }) // Reforge
  assert.equal(rekindle.rune, 'vigor')
  game.rollForgeTier.mock.mockImplementation(() => 'A')
  const item = forgeRandom()
  assert.equal(item.affix.id, 'vigor')
  assert.ok([6, 12, 18].includes(item.affix.value))
  assert.ok(item.kept)
  assert.equal(shouldDiscard(item), false)
  reload()
  assert.equal(rekindle.rune, null)
  assert.equal(rekindle.runeReady, false)
  assert.equal(rekindle.hunts.length, 2)
  assert.deepEqual(rekindle.marks, ['lord'])
})

test('Cavern pass is permanent and optional, a defeat at 220 enters the normal retry loop', () => {
  assert.equal(rekindle.start({}, { shortcut: true }), 0)
  rekindle.loadState({ count: 1, embers: 5 })
  assert.ok(rekindle.buy('shortcut'))
  assert.equal(rekindle.embers, 0)
  assert.equal(rekindle.buy('shortcut'), false)
  reload()
  assert.equal(rekindle.start({}, { shortcut: true, legacy: 'emberblade' }), 3)
  enemy.start()
  assert.equal(enemy.name, 'Dark Knight')
  assert.equal(enemy.hp, bossStats(220).hp)
  assert.equal(game.essence, 0)
  assert.equal(game.scraps, 10)
  assert.equal(rekindle.temperReady, true)
  hero.die()
  reload()
  assert.equal(game.wave, 220)
  assert.equal(game.farmMode.active, true)
  assert.ok(enemy.challengeBoss())
  enemy.takeDamage(1e9)
  assert.equal(game.wave, 221)
  assert.equal(rekindle.ashBlessing, false)
  game.maxWave = 331
  assert.equal(rekindle.start({}), 3)
  assert.equal(game.wave, 1)
  game.maxWave = 331
  assert.equal(rekindle.start({}, { route: 'iron', shortcut: true }), 3)
  assert.equal(game.wave, 220)
  assert.equal(rekindle.embers, 9)
})

test('the retired trial refunds an unspent ticket once and retains an earned blessing for one leg', () => {
  game.wave = game.maxWave = 220
  rekindle.loadState({ count: 3, embers: 5, shortcut: true })
  reload()
  reload()
  assert.equal(rekindle.embers, 7)
  assert.equal(rekindle.route, null)
  rekindle.loadState({ count: 3, embers: 5, ashBlessing: true })
  reload()
  assert.equal(rekindle.damageMultiplier, 1.12)
  game.maxWave = 331
  assert.equal(rekindle.start({}), 3)
  assert.equal(rekindle.damageMultiplier, 1)
})

test('Blood Road is available on the first return and pays exactly once at the summit', () => {
  assert.equal(rekindle.start({}, { route: 'blood' }), 3)
  reload()
  assert.equal(rekindle.route, 'blood')
  assert.equal(rekindle.completeRoute(900), false)
  game.maxWave = 900
  game.setWave(900)
  enemy.start()
  assert.equal(rekindle.leaveRoute(), false)
  assert.ok(enemy.mechanics.preview.blood)
  assert.equal(rekindle.bloodReward, 0)
  enemy.takeDamage(1e9)
  assert.equal(rekindle.embers, 3 + BLOOD_REWARD)
  assert.equal(rekindle.bloodReward, 8)
  assert.ok(rekindle.buy('shortcut'))
  reload()
  assert.equal(rekindle.bloodPaid, true)
  assert.equal(rekindle.bloodReward, BLOOD_REWARD)
  assert.equal(rekindle.completeRoute(900), false)
  assert.equal(rekindle.embers, 3 + BLOOD_REWARD - 5)
  assert.equal(rekindle.start({}), 17)
  assert.equal(rekindle.bloodPaid, false)
  assert.equal(rekindle.bloodReward, 0)
  assert.equal(rekindle.embers, 23)
  assert.equal(rekindle.route, null)
})

test('losing or leaving Blood at the final gate cannot pay for a standard victory', () => {
  rekindle.start({}, { route: 'blood' })
  game.maxWave = 900
  game.setWave(900)
  enemy.start()
  hero.die()
  reload()
  assert.equal(game.farmMode.active, true)
  assert.equal(rekindle.completeRoute(900), false)
  assert.equal(rekindle.leaveRoute(), true)
  reload()
  assert.ok(enemy.challengeBoss())
  enemy.takeDamage(1e9)
  assert.ok(game.roadCleared)
  assert.equal(rekindle.bloodReward, 0)
  assert.equal(rekindle.embers, 3)
})

test('the old three-ember receipt remains spent and a new Blood journey earns the new bonus', () => {
  game.maxWave = game.wave = 900
  game.roadCleared = true
  rekindle.loadState({ count: 3, route: 'blood', embers: 0, bloodPaid: true })
  reload()
  assert.equal(rekindle.bloodReward, 3)
  assert.equal(rekindle.completeRoute(900), false)
  assert.equal(rekindle.embers, 0)
  assert.equal(rekindle.start({}, { route: 'blood' }), 17)
  game.maxWave = 900
  game.setWave(900)
  reload()
  assert.equal(rekindle.bloodPaid, false)
  enemy.start()
  enemy.takeDamage(1e9)
  reload()
  assert.equal(rekindle.bloodReward, BLOOD_REWARD)
  assert.equal(rekindle.embers, 25)
})

test('the first Iron Road carries fractional essence across saves and ends without rerolling an enemy', () => {
  assert.equal(rekindle.start({}, { route: 'iron' }), 3)
  assert.equal(rekindle.bossEssence(2), 2)
  reload()
  assert.equal(rekindle.bossEssence(8), 11)
  game.setWave(220)
  game.maxWave = 220
  enemy.start()
  assert.equal(enemy.attack, Math.round(bossStats(220).atk * 1.4))
  hero.die()
  const { hp, encounterId, _due } = enemy
  assert.equal(rekindle.leaveRoute(), true)
  enemy.refreshAttack()
  assert.deepEqual([enemy.hp, enemy.encounterId, enemy._due], [hp, encounterId, _due])
  reload()
  assert.equal(rekindle.leaveRoute(), false)
  assert.equal(rekindle.bossEssence(10), 10)
  assert.ok(enemy.challengeBoss())
  assert.equal(enemy.attack, bossStats(220).atk)
})

test('Hollow credits newly earned tokens only, preserves unclaimed bonuses and excludes refunds', () => {
  game.tokens = 0
  quests.loadState({stepIndex: [0,3,0,0], kills: 0, forges: 80})
  quests.init()
  assert.equal(rekindle.start({}, { route: 'hollow' }), 3)
  quests.claim(1)
  assert.equal(game.tokens, 4)
  game.addTokens(10)
  assert.equal(game.tokens, 14)
  for (let i = 0; i < 250; i++) game.fireItemForged()
  const reward = () => quests.getActiveQuests().find(q => q.chainIdx === 1).reward.value
  assert.equal(reward(), 26)
  const saved = quests.getSerializableState()
  reload()
  quests.loadState(saved)
  assert.equal(rekindle.leaveRoute(), true)
  assert.equal(reward(), 26)
  quests.claim(1)
  quests.claim(1)
  assert.equal(game.tokens, 40)
})

test('a matching imprint cannot restart with the current weapon or a partial outfit retaining it', () => {
  const sword = generateUnique('emberblade', 'S')
  const helm = generateUnique('crown', 'A')
  gear.equip(sword)
  itemBox.keep(helm)
  presets.loadState({ entries: [{ id: null, outfit: { helmet: helm } }] })
  assert.ok(presets.preview(presets.entries[0]).ready)
  for (const preset of [null, 0]) {
    assert.equal(rekindle.start({}, { legacy: 'emberblade', preset }), 0)
    assert.equal(gear.getSlot('leftHand'), sword)
    assert.equal(gear.getSlot('helmet'), null)
    assert.equal(itemBox.get('helmet')?.unique, 'crown')
    assert.equal(rekindle.legacy, null)
    assert.equal(rekindle.embers, 0)
    assert.equal(game.wave, 331)
  }
  assert.equal(rekindle.start({}, { preset: 0 }), 3)
  assert.equal(gear.getSlot('helmet').unique, 'crown')
})

test('imprint restrictions use the incoming weapon before any gear moves or rewards are issued', () => {
  const sword = generateUnique('emberblade', 'S')
  const hammer = generateUnique('hammer', 'A')
  blueprints.loadState({ taught: ['emberblade', 'hammer'] })
  gear.equip(hammer)
  itemBox.keep(sword)
  presets.loadState({ entries: [{ id: null, outfit: { leftHand: sword } }] })
  assert.equal(rekindle.start({}, { preset: 0, legacy: 'emberblade' }), 0)
  assert.equal(gear.getSlot('leftHand'), hammer)
  assert.equal(itemBox.get('leftHand').unique, 'emberblade')
  assert.equal(rekindle.count, 0)
  assert.equal(rekindle.embers, 0)
  assert.equal(game.wave, 331)
  assert.equal(rekindle.start({}, { preset: 0, legacy: 'hammer' }), 3)
  assert.equal(gear.getSlot('leftHand').unique, 'emberblade')
  assert.equal(rekindle.legacy, 'hammer')
})

test('a saved outfit applies on commit only and no missing piece can consume a run', () => {
  const weapon = generateUnique('hammer', 'B')
  const worn = generateUnique('emberblade', 'S')
  gear.equip(worn)
  presets.loadState({ entries: [{ id: null, outfit: { leftHand: weapon } }] })
  assert.equal(rekindle.start({}, { route: 'blood', preset: 0 }), 0)
  itemBox.keep(weapon)
  assert.equal(rekindle.start({}, { route: 'unknown', preset: 0 }), 0)
  assert.equal(rekindle.start({}, { route: 'iron', preset: 5 }), 0)
  assert.equal(rekindle.count, 0)
  assert.equal(gear.getSlot('leftHand'), worn)
  assert.equal(rekindle.start({}, { route: 'iron', preset: 0 }), 3)
  assert.equal(gear.getSlot('leftHand').unique, 'hammer')
  assert.ok(itemBox.getAll().some(i => i.unique === worn.unique))
})
