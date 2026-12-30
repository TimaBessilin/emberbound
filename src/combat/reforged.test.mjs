import { beforeEach, afterEach, test } from 'node:test'
import assert from 'node:assert/strict'
import { classManager as classes } from '../core/classManager.js'
import { skillTreeManager as skills } from '../core/skillTreeManager.js'
import { rekindle } from '../core/reforgeJourney.js'
import { equipmentManager as gear } from '../items/equipmentManager.js'
import { generate, generateUnique, ARMOR_SLOTS } from '../items/itemData.js'
import { hero } from './hero.js'
import { armorMitigationMultiplier } from './formulas.js'
import { heroAutoAttack as attack } from './heroAutoAttack.js'

let clock
let target
function dress(...types) {
  types.forEach((armorType, i) => gear.equip({ ...generate(ARMOR_SLOTS[i], 'S'), armorType, value: 10 }))
}

function master(id) {
  classes.selectClass(id)
  const nodes = skills.nodesForClass(id)
  skills.loadState({ levels: Object.fromEntries(nodes.map(([id]) => [id, 3])) })
  hero.recalculateMaxHp()
  hero.restore()
}

beforeEach((t) => {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout', 'setInterval'], now: 1_800_000_000_000 })
  clock = 0
  t.mock.method(performance, 'now', () => clock)
  t.mock.method(Math, 'random', () => 0.99)
  rekindle.loadState()
  gear.setClassManager(classes)
  gear.clearAll()
  classes.resetRun()
  target = {
    hp: 10000,
    maxHp: 10000,
    takeDamage(n) {
      this.hp -= n
    },
  }
  classes.setEnemy(target)
  classes.setHero(hero)
  attack.setEnemy(target)
  hero.recalculateMaxHp()
  hero.restore()
})

afterEach(() => classes.resetRun())

test('two pairs coexist, class switching preserves cooldown and a single piece cannot sustain a class', () => {
  dress('heavy', 'heavy', 'light', 'light')
  assert.equal(gear.defenseBonus, 52)
  assert.equal(gear.attackSpeedBonus, 90)
  assert.ok(gear.canUseClass('warrior') && gear.canUseClass('rogue'))
  assert.equal(gear.canUseClass('deathknight'), false)
  classes.selectClass('warrior')
  assert.ok(classes.activateAbility())
  classes.selectClass('rogue')
  assert.equal(classes.isShieldActive, false)
  assert.equal(gear.attackBonus, 16)
  classes.selectClass('warrior')
  assert.equal(classes.activateAbility(), false)
  gear.equip(generateUnique('crown'))
  assert.equal(classes.selectedClass, null)
  dress('death', 'death', 'death', 'death')
  assert.equal(gear.setHpBonus, 30)
  assert.equal(hero.lifesteal, 0.03)
  assert.equal(gear.attackSpeedBonus, 0)
})

test('wall-clock rollback cannot resurrect a shield or stretch cooldowns on save and reload', (t) => {
  dress('heavy', 'heavy')
  master('warrior')
  assert.ok(classes.activateAbility())
  clock = 11000
  t.mock.timers.setTime(Date.now() - 3600000)
  assert.equal(classes.isShieldActive, false)
  assert.equal(classes.getAbilityCooldownRemaining(), 11000)
  const saved = classes.getSerializableState()
  t.mock.timers.setTime(Date.now() - 3600000)
  classes.loadState(saved)
  assert.equal(classes.getAbilityCooldownRemaining(), 11000)
  t.mock.timers.setTime(saved.savedAt + 12000)
  classes.loadState(saved)
  assert.equal(classes.getAbilityCooldownRemaining(), 0)
  classes.loadState({ selectedClass: 'warrior', cooldowns: { warrior_base: Date.now() + 3600000 } })
  assert.equal(classes.getAbilityCooldownRemaining(), 22000)
  clock += 22000
  assert.ok(classes.activateAbility())
})

test('even a 40% slow leaves openings against max-rank Warrior defenses across long fights', () => {
  dress('heavy', 'heavy', 'heavy', 'heavy')
  master('warrior')
  let openings = 0
  for (clock = 0; clock < 180000; clock += 20) {
    if (clock % 180 === 0) {
      classes.activateAbility()
      classes.activateSkill('warrior_s3r')
    }
    if (clock && clock % 2800 === 0 && !classes.checkShieldBlock()) openings++
  }
  assert.ok(openings >= 10, 'unblocked hits in three minutes: ' + openings)
})

test('Warrior converts actual wounds into one rage counter, including the triggering hit', () => {
  dress('heavy', 'heavy')
  master('warrior')
  const lost = hero.takeDamage(12) + hero.takeDamage(15)
  assert.equal(classes.getResource().value, 3)
  assert.equal(classes.classStrike(10), 30 + lost)
  assert.equal(classes.classStrike(10), 10)
  assert.equal(classes.getResource().value, 0)
})

test('Rogue spends five hits on a dodge, gets one double strike and cannot dodge again for six seconds', () => {
  dress('light', 'light')
  master('rogue')
  for (let i = 0; i < 5; i++) attack._tick()
  assert.equal(hero.takeDamage(999), 0)
  assert.equal(classes.classStrike(10), 20)
  assert.equal(classes.receiveHit(100, 500, 500), 100)
  for (let i = 0; i < 4; i++) assert.equal(classes.classStrike(10), 10)
  assert.equal(classes.receiveHit(100, 500, 500), 93)
  assert.ok(hero.takeDamage(10) > 0)
  clock = 6000
  assert.equal(hero.takeDamage(999), 0)
})

test('Death Knight blood cost summons a growing army that trades five souls for one extra life', (t) => {
  dress('death', 'death')
  master('deathknight')
  assert.ok(classes.activateAbility())
  assert.equal(hero.hp, hero.maxHp - Math.ceil(hero.maxHp * 0.1))
  let lost = 0
  for (let i = 1; i <= 5; i++) {
    const hp = target.hp
    t.mock.timers.tick(2000)
    assert.equal(classes.getResource().value, i)
    assert.ok(hp - target.hp >= lost)
    lost = hp - target.hp
  }
  hero.takeDamage(99999)
  assert.equal(hero.hp, 1)
  assert.equal(classes.isSkillActive('dk_base'), false)
  assert.equal(classes.getResource().value, 0)
  const before = target.hp
  t.mock.timers.tick(2000)
  assert.equal(target.hp, before)
  hero.takeDamage(99999)
  assert.equal(hero.hp, hero.maxHp)
})

test('a full army banks the next cast until Soul Pact consumes the squad', t => {
  dress('death', 'death')
  master('deathknight')
  let summons = 0
  t.after(classes.on('abilityActivated', (_, id) => { if (id === 'dk_base') summons++ }))
  assert.ok(classes.activateAbility())
  assert.equal(classes.getChargesFor('dk_base'), 5)
  clock = 35000
  t.mock.timers.tick(clock)
  const before = hero.hp
  assert.equal(classes.activateAbility(), false)
  assert.equal(classes.getAbilityCooldownRemaining(), 0)
  assert.equal(hero.hp, before)
  assert.equal(summons, 1)
  hero.takeDamage(99999)
  assert.equal(hero.hp, 1)
  assert.equal(classes.skeletons, 0)
  assert.ok(classes.activateAbility())
  assert.equal(classes.getAbilityCooldownRemaining(), 35000)
  assert.equal(classes.getChargesFor('dk_base'), 5)
  assert.equal(summons, 2)
  assert.equal(hero.hp, 1)
})

test('a lethal blow consumes the army once and leaves a four-second ward per living skeleton', t => {
  dress('death', 'death')
  master('deathknight')
  classes.raiseArmy(1)
  t.mock.timers.tick(10000)
  hero.takeDamage(99999)
  const ward = Math.round(hero.maxHp * 0.09)
  assert.equal(hero.hp, 1)
  assert.equal(classes.getResource().value, 0)
  assert.equal(classes.skeletons, 0)
  assert.equal(classes.activateSkill('dk_s2r'), true) // casting Bone Armor replaces the ward
  assert.equal(classes.receiveHit(hero.maxHp + 1, hero.maxHp, hero.maxHp), 1)
  classes.raiseArmy(1)
  t.mock.timers.tick(10000)
  hero.takeDamage(99999)
  assert.ok(classes.isSkillActive('dk_s2r'))
  assert.equal(classes.receiveHit(ward - 1, 1, hero.maxHp), 0)
  clock = 4000
  assert.equal(classes.isSkillActive('dk_s2r'), false)
  assert.equal(classes.receiveHit(1, 1, hero.maxHp), 1)
})

test('Bone Armor spends exactly the HP damage after defense and passes through overflow', () => {
  dress('death', 'death', 'death', 'death')
  master('deathknight')
  const hp = hero.maxHp
  const raw = Math.round(hp * armorMitigationMultiplier(hero.defense))
  assert.ok(raw > hp)
  assert.ok(classes.activateSkill('dk_s2r'))
  assert.equal(hero.takeDamage(5), 0)
  assert.equal(hero.takeDamage(raw), Math.round(5 / armorMitigationMultiplier(hero.defense)))
  assert.equal(classes.isSkillActive('dk_s2r'), false)
  assert.equal(classes.getResource().value, 0)
})

test('a shield from five skeletons breaks after 15% HP and disappears on a class change', t => {
  dress('death', 'death', 'light', 'light')
  master('deathknight')
  classes.activateAbility()
  t.mock.timers.tick(10000)
  hero.takeDamage(99999)
  assert.equal(classes.receiveHit(Math.round(hero.maxHp * 0.15), 1, hero.maxHp), 0)
  assert.equal(classes.isSkillActive('dk_s2r'), false)
  classes.raiseArmy()
  t.mock.timers.tick(10000)
  hero.takeDamage(99999)
  assert.ok(classes.isSkillActive('dk_s2r'))
  classes.selectClass('rogue')
  assert.equal(classes.isSkillActive('dk_s2r'), false)
  assert.equal(classes.receiveHit(2, 1, hero.maxHp), 2)
})

test('runes affect the correct stats and rekindling scales health, attacks and ability damage separately', () => {
  gear.equip({ ...generate('helmet', 'S'), armorType: 'light', affix: { id: 'might', value: 6 } })
  gear.equip({ ...generate('boots', 'S'), armorType: 'heavy', affix: { id: 'haste', value: 40 } })
  gear.equip({ ...generate('coat', 'S'), armorType: 'death', affix: { id: 'vigor', value: 18 } })
  hero.recalculateMaxHp()
  assert.equal(attack.damage, 11)
  assert.equal(attack.intervalMs, 1460)
  assert.equal(hero.maxHp, 78)
  rekindle.loadState({ levels: { might: 3, heart: 2, mastery: 5 } })
  hero.recalculateMaxHp()
  assert.equal(hero.maxHp, Math.round(78 * 1.24))
  assert.equal(attack.damage, Math.round(11 * 1.36))
  dress('light', 'light')
  master('rogue')
  classes.activateAbility()
  assert.equal(classes.rollCrit(), 4 * 1.6)
  classes.resetRun()
  assert.equal(classes.selectedClass, 'rogue')
  assert.equal(classes.getAbilityCooldownRemaining(), 0)
  assert.equal(skills.getLevel('rogue_base'), 3)
})

test('Blood Axe heals, Dawnspear checks enemy health before impact, Stonebreaker trades speed for double hits', () => {
  gear.equip(generateUnique('bloodaxe', 'S'))
  hero.hp = 1
  attack._tick()
  assert.equal(hero.hp, 1 + Math.floor(77 * 0.07))
  gear.equip(generateUnique('spear', 'S'))
  target.hp = 5001
  attack._tick()
  assert.equal(target.hp, 5001 - Math.round(72 * 1.6))
  target.hp = 5000
  attack._tick()
  assert.equal(target.hp, 5000 - 72)
  gear.equip(generateUnique('maul', 'S'))
  assert.equal(attack.intervalMs, 1600)
  for (const damage of [85, 170, 85, 170]) {
    const before = target.hp
    attack._tick()
    assert.equal(before - target.hp, damage)
  }
  gear.equip(generateUnique('hammer', 'S'))
  assert.equal(attack.intervalMs, 1525)
  assert.equal(gear.hitDelay(240), 325)
})

test('Soul Drain scales with remaining health, and a boss limits healing from a single weapon hit', () => {
  dress('death', 'death')
  master('deathknight')
  target.isBoss = true
  assert.ok(classes.activateSkill('dk_s2l'))
  assert.equal(target.hp, 9000)
  assert.ok(classes.activateSkill('dk_s3l'))
  assert.equal(classes.getDKLifestealBonus(), 0.3)
  gear.equip(generateUnique('bloodaxe','S'))
  hero.hp = 1
  attack._tick()
  assert.equal(hero.hp, 1 + Math.ceil(hero.maxHp * 0.11))
  target.takeDamage = () => 5
  hero.hp = 1
  attack._tick()
  assert.equal(hero.hp, 1 + Math.floor(5 * hero.lifesteal))
})

test('Rogue burst ends cleanly and never refreshes itself when system time changes', (t) => {
  dress('light', 'light')
  master('rogue')
  assert.ok(classes.activateSkill('rogue_s2l'))
  assert.ok(classes.activateSkill('rogue_s3r'))
  assert.ok(classes.activateSkill('rogue_s2r'))
  assert.equal(classes.getBattleFrenzyMultiplier(), 1.6)
  assert.equal(Math.round(classes.getCritChance() * 100), 60)
  for (let n = 0; n < 4; n++) assert.equal(classes.rollCrit(), 6)
  assert.equal(classes.rollCrit(), 1)
  t.mock.timers.setTime(42)
  clock = 7001
  assert.equal(classes.getBattleFrenzyMultiplier(), 1)
  assert.ok(classes.getCritChance() > 0.5)
  clock = 10001
  assert.equal(classes.getCritChance(), 0.2)
  assert.equal(classes.getSkillCooldownRemaining('rogue_s3r'), 9999)
})
