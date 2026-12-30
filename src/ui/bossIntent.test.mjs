import test from 'node:test'
import assert from 'node:assert/strict'
import { createBossMechanics } from '../combat/bossMechanics.js'
import { bossStats } from '../core/balance.js'
import { bossDetails, bossIntent } from './bossIntent.js'

function encounter(wave) {
  const { hp, atk } = bossStats(wave)
  return { isBoss: true, hp, attack: atk, mechanics: createBossMechanics(wave) }
}

test('ordinary enemies, retreat and the victory frame leave the rematch slot free', () => {
  for (const enemy of [{ isBoss: false }, { ...encounter(5), isBoss: false }, { ...encounter(5), hp: 0 }]) {
    assert.equal(bossIntent(enemy), null)
    assert.equal(bossDetails(enemy), '')
  }
})

test('each boss shows a distinct mark and previews the actual next attack without consuming it', () => {
  const marks = new Set()
  for (const wave of [5, 10, 15, 20, 25, 900]) {
    const enemy = encounter(wave)
    marks.add(bossIntent(enemy).content.match(/<svg.*?<\/svg>/)[0])
    for (let i = 0; i < 3; i++) {
      const move = enemy.mechanics.preview
      const {content: hud, progress, danger} = bossIntent(enemy)
      const detail = bossDetails(enemy)
      assert.ok(hud.includes(move.label) && hud.includes(move.phase))
      assert.equal(danger, move.danger)
      assert.equal(progress, Math.round(move.progress * 100) + '%')
      assert.ok(detail.includes(move.hint))
      assert.deepEqual(enemy.mechanics.preview, move)
      const power = enemy.mechanics.strike(enemy.attack)
      assert.ok(hud.includes(power + ' ATK'))
      assert.ok(detail.includes(power + ' damage before defense'))
    }
  }
  assert.equal(marks.size, 6)
})

test('breaking a guard updates the forecast before the boss can swing', () => {
  const enemy = encounter(10)
  assert.match(bossIntent(enemy).content, /Guard up/)
  enemy.mechanics.receive(10, 'crit')
  assert.match(bossIntent(enemy).content, /Guard broken/)
  assert.equal(bossIntent(enemy).danger, false)
  assert.match(bossDetails(enemy), /Guard broken/)
})
