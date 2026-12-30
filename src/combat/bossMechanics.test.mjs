import { test } from 'node:test'
import assert from 'node:assert/strict'
import { BOSS_NAMES, bossNameForWave, createBossMechanics } from './bossMechanics.js'
import { bossStats, LAST_WAVE } from '../core/balance.js'

test('all road encounters forecast the exact next strike, regardless of how often it is inspected', () => {
  const ids = ['king', 'knight', 'troll', 'wyvern', 'lord', 'dragon']
  assert.equal(bossNameForWave(1), 'Goblin King')
  assert.equal(bossNameForWave(LAST_WAVE), 'Ancient Dragon')
  for (let wave = 5; wave <= LAST_WAVE; wave += 5) {
    const boss = createBossMechanics(wave)
    const { atk } = bossStats(wave)
    const index = (wave / 5 - 1) % ids.length
    assert.equal(bossNameForWave(wave - 1), BOSS_NAMES[index])
    for (let swing = 0; swing < 6; swing++) {
      const move = boss.preview
      assert.equal(move.id, ids[index])
      assert.ok(move.label.length <= 16 && move.phase.length <= 14)
      assert.ok(move.hint && move.progress >= 0 && move.progress <= 1)
      assert.equal(move.danger, move.multiplier > 1)
      assert.deepEqual(boss.preview, move)
      assert.equal(boss.strike(atk), Math.round(atk * move.multiplier))
    }
  }
})

test('the first king spreads the same damage over two jabs and a cleave, leaving room for the Crown', () => {
  const boss = createBossMechanics(5)
  const { atk } = bossStats(5)
  const opening = boss.preview
  assert.equal(boss.preview.danger, false)
  const first = boss.strike(atk)
  const second = boss.strike(atk)
  assert.equal(first, second)
  assert.equal(boss.preview.danger, true)
  const cleave = boss.strike(atk)
  assert.ok(cleave > first)
  assert.equal(first + second + cleave, atk * 3)
  assert.ok(atk * 3 < 48)
  assert.deepEqual(boss.preview, opening)
})

test('Dark Knight guards weapon hits until a critical or double strike, then opens up after the bash', () => {
  const boss = createBossMechanics(10)
  assert.equal(boss.receive(100, 'normal'), 80)
  assert.equal(boss.receive(100, 'burn'), 100)
  assert.equal(boss.receive(0, 'crit'), 0)
  assert.equal(boss.preview.danger, true)
  assert.equal(boss.receive(100, 'crit'), 100)
  assert.equal(boss.receive(100, 'normal'), 100)
  assert.ok(boss.strike(100) < 100)
  assert.equal(boss.receive(100, 'normal'), 115)
  boss.strike(100)
  assert.equal(boss.receive(100, 'frost'), 80)
  assert.ok(boss.strike(100) > 100)
})

test('Stone Troll plates crack from separate hits and regrow after two swings', () => {
  for (const [wave, count] of [[195, 4], [225, 7], [645, 7], [675, 10]]) {
    assert.equal(createBossMechanics(wave).preview.phase, count + '/' + count + ' plates')
  }
  const boss = createBossMechanics(15)
  const opening = boss.preview
  assert.ok(boss.receive(100, 'normal', 1000, 1000, 'maul') < 100)
  assert.equal(boss.preview.progress, 0.5)
  boss.receive(1, 'spirit', 900, 1000, 'maul')
  assert.equal(boss.preview.progress, 0.25)
  boss.receive(1, 'burn')
  assert.equal(boss.preview.progress, 0)
  assert.ok(boss.strike(100) < 100)
  assert.ok(boss.receive(100, 'normal') > 100)
  boss.strike(100)
  assert.deepEqual(boss.preview, opening)
})

test('a Wyvern can be grounded by a critical hammer blow but never by an unrelated effect', () => {
  const boss = createBossMechanics(20)
  for (const kind of ['reflect', 'burn', 'spirit', 'drain']) boss.receive(1, kind, 100, 100, 'hammer')
  assert.equal(boss.preview.danger, true)
  boss.receive(1, 'crit', 100, 100, 'hammer')
  assert.ok(boss.strike(100) < 100)
  assert.equal(boss.receive(100, 'frost'), 115)
  boss.strike(100)
  assert.equal(boss.preview.danger, true)
  boss.receive(1, 'frost')
  assert.equal(boss.preview.danger, false)
})

test('Death Lord keeps broken seals through Grave touch, spends them on harvest, then starts fresh', () => {
  const boss = createBossMechanics(25)
  const opening = boss.preview
  boss.receive(1, 'burn')
  boss.strike(100)
  assert.equal(boss.preview.progress, 2 / 3)
  boss.receive(1, 'reflect')
  assert.equal(boss.preview.progress, 1 / 3)
  boss.receive(1, 'normal')
  for (let i = 0; i < 5; i++) boss.receive(1, 'burn')
  assert.equal(boss.preview.progress, 0)
  assert.ok(boss.strike(100) < 100)
  assert.deepEqual(boss.preview, opening)
  boss.strike(100)
  assert.ok(boss.strike(100) > 100)
})

test('Dawnspear doubles interruption pressure without doubling damage or borrowed effects', () => {
  const boss = createBossMechanics(900)
  assert.equal(boss.receive(10, 'burn', 1000, 1000, 'spear'), 10)
  assert.equal(boss.preview.progress, 0.75)
  assert.equal(boss.receive(15, 'crit', 990, 1000, 'spear'), 15)
  assert.equal(boss.preview.phase, 'Disrupted')
})

test('Ancient Dragon pressure is local to each inhale and low health shortens only the next cycle', () => {
  const boss = createBossMechanics(LAST_WAVE)
  for (let i = 0; i < 3; i++) boss.receive(10, 'crit', 1000 - i * 10, 1000)
  assert.equal(boss.preview.danger, true)
  boss.receive(10, 'burn', 970, 1000)
  assert.equal(boss.preview.progress, 0)
  assert.ok(boss.strike(100) < 100)
  assert.ok(boss.receive(200, 'normal', 960, 1000) > 200)
  boss.strike(100)
  assert.equal(boss.preview.label, 'Claw')
  boss.strike(100)
  assert.equal(boss.preview.progress, 1)
  assert.ok(boss.strike(100) > 100)
  boss.receive(10, 'normal', 340, 1000)
  boss.strike(100)
  assert.equal(boss.preview.phase, 'Fury')
  assert.equal(boss.preview.danger, true)
  assert.equal(createBossMechanics(LAST_WAVE).preview.phase, 'Inhaling')
})
