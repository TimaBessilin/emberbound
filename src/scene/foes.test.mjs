import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ENEMY_NAMES, BOSS_NAMES, enemy } from '../combat/enemy.js'
import { createBossMechanics } from '../combat/bossMechanics.js'
import { hero } from '../combat/hero.js'
import { equipmentManager } from '../items/equipmentManager.js'
import { gameManager } from '../core/gameManager.js'
import { foes, enemyBust } from './foes/roster.js'
import { newEncounter, contact, foePose, crossing } from './foes/timing.js'
import { W, durations, render } from './knights/pixels.js'

test('every campaign enemy has a distinct portrait and complete left-facing animation cells', () => {
  const names = [...ENEMY_NAMES, ...BOSS_NAMES]
  assert.deepEqual(Object.keys(foes), names)
  assert.equal(new Set(names.map(enemyBust)).size, names.length)
  assert.equal(enemyBust('Unknown'), '')
  for (const name of names) {
    const [draw] = foes[name]
    assert.match(enemyBust(name), /<path fill=/)
    const bounds = []
    for (const [clip, times] of Object.entries(durations)) {
      const frames = times.map((_, i) => {
        const p = render(draw, clip, i, bounds)
        assert.ok(p.some(Boolean) && !p.slice(55 * W).some(Boolean), name + ' ground')
        if ((clip === 'slash' && i === 4) || (clip === 'heavy' && i === 6))
          assert.ok(
            p.some((v, j) => v && j % W < 10),
            name + ' reach'
          )
        return p.join()
      })
      assert.equal(new Set(frames).size, times.length, name + ' ' + clip)
    }
    assert.deepEqual(bounds, [], name)
  }
})

test('real contact gates the strike frame, with opposite openers for bosses and ordinary mobs', () => {
  for (const boss of [true, false]) {
    const actor = newEncounter(boss, 350)
    let now = actor.start
    for (const interval of [2000, 1600, 2200, 320]) {
      now += interval
      const heavy = (actor.swings % 2 === 0) === boss
      const clip = heavy ? 'heavy' : 'slash'
      const frame = heavy ? 6 : 4
      const windup = foePose(actor, now - 1, { interval, until: 1 })
      assert.equal(windup.clip, clip)
      assert.equal(windup.frame, frame - 1)
      contact(actor, now, interval)
      const hit = foePose(actor, now)
      assert.equal(hit.clip, clip)
      assert.equal(hit.frame, frame)
      const [a, b] = crossing(123, hit.shift, boss)
      assert.ok(a > 0 && b > 0 && a + b <= (boss ? 145 : 177))
      assert.equal(foePose(actor, now, {}, true).clip, 'idle')
    }
  }
})

test('the scripted windup and contact agree even after a disrupted breath or a second jab', () => {
  for (const wave of [5, 10, 15, 20, 25, 900]) {
    const boss = createBossMechanics(wave)
    const actor = newEncounter(true, 0)
    for (let now = 2000; now <= 8000; now += 2000) {
      if (wave === 900) boss.receive(50, 'normal', 1000, 1000)
      const move = boss.preview
      const clock = { interval: 2000, until: 1, move }
      const before = foePose(actor, now - 1, clock)
      assert.equal(before.clip, move.clip)
      boss.strike(100)
      contact(actor, now, clock.interval, move)
      const hit = foePose(actor, now, { ...clock, move: boss.preview })
      assert.equal(hit.clip, move.clip)
      assert.equal(hit.frame, before.frame + 1)
    }
  }
  const wyvern = createBossMechanics(20)
  const actor = newEncounter(true, 0)
  const pose = reduced => foePose(actor, 1000, { move: wyvern.preview, until: 1000 }, reduced)
  assert.ok(pose(false).hop > 0)
  assert.equal(pose(true).hop, 0)
  wyvern.receive(1, 'frost')
  assert.equal(pose(false).hop, 0)
})

test('incoming damage reacts without inventing another attack or leaking into the next encounter', () => {
  const actor = newEncounter(false, 20)
  for (const kind of ['burn', 'spirit', 'normal', 'reflect']) {
    actor.hurt = { start: 560, kind }
    const recoil = foePose(actor, 630)
    assert.equal(recoil.clip, 'hurt')
    assert.ok(recoil.flash && recoil.shift < 0)
    assert.equal(actor.swings, 0)
    assert.equal(foePose(actor, 630, {}, true).flash, false)
  }
  contact(actor, 562, 2000)
  assert.equal(foePose(actor, 575).clip, 'slash')
  const next = newEncounter(false, 570)
  assert.equal(foePose(next, 575).clip, 'idle')
  assert.equal(foePose(next, 575).flash, false)
})

test('even a fully blocked hit plays once, follows a mid-swing slow and stops when the encounter ends', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval'] })
  let now = 0,
    hammer = false
  t.mock.method(performance, 'now', () => now)
  t.mock.method(equipmentManager, 'hasUnique', (id) => id === 'hammer' && hammer)
  const calls = []
  t.mock.method(hero, 'takeDamage', () => {
    calls.push('blocked')
    return 0
  })
  const unsubscribe = enemy.on('attack', (interval) => calls.push(interval))
  t.after(() => {
    unsubscribe()
    enemy._stop()
  })
  enemy.spawnForWave(4)
  const id = enemy.encounterId
  now = 1000
  t.mock.timers.tick(1000)
  hammer = true
  gameManager.fireEquipChanged()
  const interval = enemy.attackInterval
  assert.ok(interval > 2000)
  const remaining = Math.round(interval / 2)
  now += remaining - 1
  t.mock.timers.tick(remaining - 1)
  assert.deepEqual(calls, [])
  now++
  t.mock.timers.tick(1)
  assert.deepEqual(calls, [interval, 'blocked'])
  enemy.spawnForWave(4)
  assert.notEqual(id, enemy.encounterId)
  enemy._stop()
  t.mock.timers.tick(interval * 3)
  assert.deepEqual(calls, [interval, 'blocked'])
})
