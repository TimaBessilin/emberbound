import { test, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import { classManager as classes } from '../core/classManager.js'
import { skillTreeManager as tree } from '../core/skillTreeManager.js'
import { equipmentManager as gear } from '../items/equipmentManager.js'
import { ARMOR_SLOTS, generate } from '../items/itemData.js'
import { hero } from '../combat/hero.js'
import { heroAutoAttack as attack } from '../combat/heroAutoAttack.js'
import { EventEmitter } from '../core/eventEmitter.js'
import { connectSkills, createSkillEffects, paintEffects } from './skills/live.js'

const effects = createSkillEffects()
const game = new EventEmitter()
const enemy = {
  encounterId: 1,
  hp: 100000,
  maxHp: 100000,
  takeDamage(n) {
    this.hp -= n
  },
}
classes.init(game)
connectSkills({ skill: effects.cue, resetSkills: effects.reset }, classes, attack, enemy)
let now
let random
beforeEach((t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval'] })
  now = 0
  random = 0.99
  t.mock.method(performance, 'now', () => now)
  t.mock.method(Math, 'random', () => random)
  gear.setClassManager(classes)
  gear.clearAll()
  classes.resetRun()
  enemy.hp = enemy.maxHp
  enemy.encounterId = 1
  classes.setEnemy(enemy)
  classes.setHero(hero)
  attack.setEnemy(enemy)
})
afterEach(() => classes.resetRun())

function select(owner) {
  const armorType = { warrior: 'heavy', rogue: 'light', deathknight: 'death' }[owner]
  for (const type of ARMOR_SLOTS) gear.equip({ ...generate(type, 'A'), armorType })
  classes.selectClass(owner)
  tree.loadState({ levels: Object.fromEntries(tree.nodesForClass(owner).map(([id]) => [id, 3])) })
  hero.recalculateMaxHp()
  hero.restore()
}
function cast(...ids) {
  for (const id of ids) assert.equal(classes.activateSkill(id), true, id)
}
function sample(reduced = false) {
  const frame = effects.sample(now, classes, enemy.encounterId, reduced)
  const draw = {
    fillRect(...xywh) {
      assert.ok(xywh.every(Number.isFinite))
    },
  }
  for (const back of [true, false]) paintEffects(draw, frame, { hx: 64, hy: 88, ex: 135, ey: 88 }, back)
  return Object.fromEntries(frame.layers.map((layer) => [layer.id, layer]))
}

test('shield takes precedence over wall, bash and rage wait for weapon contact', () => {
  select('warrior')
  hero.hp--
  cast('warrior_base', 'warrior_s2l', 'warrior_s2r', 'warrior_s3l', 'warrior_s3c', 'warrior_s3r')
  now = 350
  assert.equal(sample().warrior_s3c.healed, true)
  assert.equal(sample().warrior_s2r, undefined)
  assert.equal(sample().warrior_base.hit, Infinity)
  for (let i = 0; i < 3; i++) assert.equal(hero.takeDamage(20), 0)
  assert.equal(classes.getChargesFor('warrior_s3r'), 3)
  assert.equal(sample().warrior_passive.rage, 3)
  attack._tick()
  now += 73
  const frame = sample()
  for (const id of ['warrior_s2l', 'warrior_s3l', 'warrior_s2r', 'warrior_passive', 'warrior_base'])
    assert.equal(frame[id].hit, 73, id)
  assert.equal(frame.warrior_passive.rage, 0)
  now = 6200
  assert.equal(sample().warrior_base, undefined)
  assert.equal(hero.takeDamage(20), 0)
  assert.equal(classes.getChargesFor('warrior_s3r'), 2)
  assert.equal(sample().warrior_s3r.hit, 0)
  now += 194
  sample()
  assert.equal(sample(true).warrior_s3r, undefined)
})

test('mark, shadow, dodge, riposte and kill refunds follow the actual charge order', () => {
  select('rogue')
  cast('rogue_base', 'rogue_s2l', 'rogue_s2r', 'rogue_s3l', 'rogue_s3c', 'rogue_s3r')
  now = 350
  game.emit('enemyKilled')
  assert.equal(sample().rogue_s3c, undefined)
  attack._tick()
  now += 57
  const first = sample()
  assert.equal(first.rogue_base.hit, Infinity)
  assert.equal(first.rogue_s2r.charges, 3)
  assert.deepEqual(first.rogue_s2l.cuts, [57])
  for (let i = 0; i < 4; i++) {
    now += 500
    attack._tick()
  }
  assert.equal(sample().rogue_base.charges, 3)
  assert.equal(sample().rogue_base.hit, 0)
  assert.equal(hero.takeDamage(5), 0)
  now += 50
  assert.equal(sample().rogue_passive.dodge, 50)
  assert.equal(sample().rogue_s3l.hit, Infinity)
  hero.takeDamage(5)
  assert.equal(sample().rogue_s3l.hit, 0)
  attack._tick()
  game.emit('enemyKilled')
  now += 75
  assert.equal(sample().rogue_passive.hit, 75)
  assert.equal(sample().rogue_base.charges, 4)
  enemy.encounterId++
  assert.equal(sample().rogue_base.hit, Infinity)
  assert.ok(sample().rogue_s3c)
  assert.equal(sample(true).rogue_s3c, undefined)
  for (let i = 0; i < 5; i++) {
    now += 480
    attack._tick()
  }
  assert.equal(sample().rogue_s3r, undefined)
  random = 0
  attack._tick()
  now += 75
  assert.ok(sample().rogue_s3r)
  classes.forceDeselect()
  assert.equal(effects.sample(now, classes, 1), null)
  select('rogue')
  assert.deepEqual(sample(), {})
})

test('one attacker per live skeleton, plague changes volleys and pact consumes the squad', (t) => {
  select('deathknight')
  cast('dk_base', 'dk_s2l', 'dk_s2r', 'dk_s3l', 'dk_s3c')
  now = 350
  assert.ok(sample().dk_s2l)
  assert.equal(sample().dk_base.slots.length, 5)
  assert.equal(sample().dk_s3l, undefined)
  hero.takeDamage(20)
  attack._tick()
  now += 120
  assert.ok(sample().dk_s3l)
  assert.equal(sample().dk_s2r.hit, 120)
  assert.equal(sample().dk_s3c.hit, 120)
  now = 2000
  t.mock.timers.tick(2000)
  now += 90
  assert.ok(sample().dk_base.slots.every((slot) => !slot.venom && slot.attack === 90))
  hero.restore()
  attack._tick()
  assert.equal(sample().dk_s3l, undefined)
  cast('dk_s3r')
  now = 4000
  t.mock.timers.tick(2000)
  now += 95
  assert.ok(sample().dk_s3r.slots.every((slot) => slot.venom && slot.attack === 95))
  assert.ok(sample(true).dk_s3r.slots.every((slot) => slot.attack === Infinity))
  for (let i = 0; i < 3; i++) game.emit('enemyKilled')
  hero.takeDamage(9999999)
  assert.equal(hero.hp, 1)
  assert.equal(classes.skeletons, 0)
  assert.equal(sample().dk_s3r, undefined)
  assert.ok(sample().deathknight_passive)
  now += 680
  sample()
  assert.equal(sample(true).deathknight_passive, undefined)
  classes.resetRun()
  assert.deepEqual(sample(), {})
})

test('a lethal spirit hit cannot paint five projectiles or carry over to the next enemy', (t) => {
  select('deathknight')
  cast('dk_base')
  enemy.hp = 1
  now = 2000
  t.mock.timers.tick(2000)
  now += 110
  assert.equal(sample().dk_base.slots.filter((s) => Number.isFinite(s.attack)).length, 1)
  enemy.encounterId++
  assert.ok(sample().dk_base.slots.every((s) => s.attack === Infinity))
})
