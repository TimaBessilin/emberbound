import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Bestiary, bestiary, foeAt } from './bestiary.js'
import { BOSS_NAMES, createBossMechanics } from '../combat/bossMechanics.js'
import { bestiaryView, selectFoe, study } from '../ui/bestiary.js'
import { bossStats } from './balance.js'
import { enemy } from '../combat/enemy.js'
import { gameManager } from './gameManager.js'
import { hero } from '../combat/hero.js'

test('a real spawn reveals the king before victory, a loss does not award a kill', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout','setInterval'] })
  t.after(() => enemy._stop())
  bestiary.loadState()
  gameManager.setWave(5)
  enemy.start()
  selectFoe(undefined, enemy.name)
  const first = bestiaryView()
  assert.match(first, /Goblin King/)
  assert.match(first, /Royal cleave/)
  assert.match(first, /Undefeated/)
  assert.doesNotMatch(first, /Dragon|Skeleton|Shield bash/)
  hero.die()
  assert.equal(bestiary.entries.get('Goblin King').beaten, 0)
  assert.equal(enemy.name, 'Goblin')
  assert.ok(enemy.challengeBoss())
  enemy.takeDamage(enemy.hp)
  assert.equal(bestiary.entries.get('Goblin King').beaten, 5)
  assert.equal(bestiary.entries.get('Demon').beaten, 0)
})

test('traits and highest wins survive travel and serialization without invented records', () => {
  const book = new Bestiary()
  book.observe(1, true)
  book.observe(9, true)
  book.observe(33, false, 'swift')
  book.observe(33, false, 'swift')
  book.observe(4, true)
  const saved = structuredClone(book.getSerializableState())
  saved.Unknown = { seen: 1 }
  saved.Skeleton = { seen: 5 }
  saved.Goblin.traits.push('<b>')
  book.loadState(saved)
  assert.deepEqual(book.getSerializableState(), { Goblin: {seen: 33, beaten: 9, traits: ['swift']} })
  book.loadState()
  assert.equal(book.entries.size, 0)
})

test('legacy saves keep the actual opening guards, delayed first Bat, and unbeaten dragon', () => {
  const book = new Bestiary()
  book.migrate(5, [], false)
  assert.equal(foeAt(4), 'Goblin')
  assert.equal(book.entries.size, 4)
  assert.equal(book.entries.has('Bat'), false)
  assert.equal(book.entries.get('Goblin King').beaten, 0)
  book.migrate(12, [5,10], false)
  assert.equal(book.entries.get('Bat').seen, 12)
  book.migrate(900, [], false)
  assert.equal(book.entries.size, 14)
  assert.equal(book.entries.get('Ancient Dragon').beaten, 870)
  book.migrate(900, [900], false)
  assert.equal(book.entries.get('Ancient Dragon').beaten, 900)
})

test('all boss pages include their real attacks and counters without advancing a fight', () => {
  const moves = [
    ['Jab','Royal cleave'], ['Shield bash','Blade sweep'], ['Quake','Stumble'],
    ['Sky dive','Wing buffet'], ['Grave touch','Soul harvest'], ['Dragon breath','Tail sweep','Claw'],
  ]
  for (let wave = 5; wave <= 900; wave+=5) {
    const page = study(wave)
    const boss = createBossMechanics(wave)
    assert.deepEqual(page.moves.map(m => m.label), moves[BOSS_NAMES.indexOf(foeAt(wave))])
    assert.equal(page.hint, boss.preview.hint)
    for (let swing=0; swing<6; swing++) {
      const m = page.moves.find(m=>m.label === boss.preview.label)
      const damage = boss.strike(bossStats(wave).atk)
      assert.ok(m.min <= damage && damage <= m.max)
    }
  }
})

test('a nearly shattered troll still uses Quake at a fraction of its original bonus', () => {
  const wave = 885
  const troll = createBossMechanics(wave)
  const [quake] = study(wave).moves
  for (let i = 0; i < 9; i++) troll.receive(1, 'normal')
  assert.equal(troll.preview.label, 'Quake')
  assert.equal(quake.min, troll.strike(bossStats(wave).atk))
  assert.ok(quake.min < quake.max)
})
