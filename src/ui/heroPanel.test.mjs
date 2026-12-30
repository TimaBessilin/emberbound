import test from 'node:test'
import assert from 'node:assert/strict'
import { heroPanel } from './heroPanel.js'
import { heroLevelManager as level } from '../core/heroLevelManager.js'

test('Hero keeps all seven attributes together, with point controls only on trainable stats', () => {
  for (const statPoints of [0, 3]) {
    level.loadState({ level: 4, xp: 0, statPoints })
    const panel = heroPanel()
    assert.equal(panel.match(/class="attribute /g).length, 7)
    assert.deepEqual([...panel.matchAll(/data-do="stat:(\w+)"/g)].map(m => m[1]), ['power', 'vitality', 'quickness'])
    assert.equal(panel.match(/class="add-point" [^>]*disabled/g)?.length || 0, statPoints ? 0 : 3)
    const passive = panel.split('class="attribute passive"').slice(1)
    assert.equal(passive.length, 4)
    for (const [i, label] of ['Defense', 'Critical chance', 'Regeneration', 'Life steal'].entries()) {
      assert.ok(passive[i].includes(label))
      assert.doesNotMatch(passive[i], /<button/)
    }
  }
})
