import test from 'node:test'
import assert from 'node:assert/strict'
import { equipmentManager as gear } from '../items/equipmentManager.js'
import { generate } from '../items/itemData.js'
import { classManager } from '../core/classManager.js'
import { gameManager } from '../core/gameManager.js'
import { skillPaths } from './skillsPanel.js'

test('Skills moves from a matching pair to class selection and then the class tree', () => {
  assert.deepEqual(skillPaths().map(p => p.action), ['tree', 'classes', 'perks'])
  for (const type of ['helmet', 'boots']) {
    gear.equip({ ...generate(type, 'C'), armorType: 'heavy' })
    assert.equal(skillPaths()[1].ready, type === 'boots')
  }
  classManager.selectClass('warrior')
  const job = skillPaths()[1]
  assert.equal(job.action, 'skills')
  assert.equal(job.ready, 0)
  gameManager.addEssence(job.cost)
  assert.ok(skillPaths()[1].ready > 0)
  assert.equal(skillPaths()[0].ready, 0)
})
