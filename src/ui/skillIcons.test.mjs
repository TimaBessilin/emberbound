import { test } from 'node:test'
import assert from 'node:assert/strict'
import { SKILL_TREE } from '../core/skillTreeManager.js'
import { TOKEN_TREE } from '../core/tokenTreeManager.js'
import { CLASS_DEFS } from '../core/classManager.js'
import { skillArt } from './art/skills.js'
import { skillIcon, passiveIcon } from './skillIcons.js'
import { icon } from './pixels.js'

test('Crest for talents and innate traits, Burst for every automatic ability', () => {
  const talents = Object.keys(TOKEN_TREE)
  const abilities = Object.keys(SKILL_TREE)
  const classes = Object.keys(CLASS_DEFS)
  const crests = [...talents, ...classes.map((cls) => cls + '_passive')]
  assert.deepEqual(Object.keys(skillArt).sort(), [...crests, ...abilities].sort())
  for (const id of crests) assert.equal(skillArt[id].variant, 'A', id)
  for (const id of abilities) {
    assert.equal(typeof SKILL_TREE[id].cooldown, 'function')
    assert.equal(skillArt[id].variant, 'B', id)
  }
  for (const cls of classes) assert.equal(passiveIcon(cls, 17), skillIcon(cls + '_passive', 17))
  assert.notEqual(skillIcon('blade', 32), icon('blade', 32))
})

test('all skill icons have distinct 24px silhouettes and scale from the same transparent cell', () => {
  const icons = new Set()
  for (const [id, { colors, rows }] of Object.entries(skillArt)) {
    assert.equal(rows.length, 24, id)
    for (const row of rows) {
      assert.equal(row.length, 24, id)
      for (const ink of row) if (ink !== '.') assert.match(colors[ink], /^#[0-9a-f]{6}$/i, id)
    }
    const art = rows.join('')
    assert.ok(art.includes('.') && art.replaceAll('.', '').length > 35, id)
    const small = skillIcon(id, 17)
    assert.match(small, /<path fill="/)
    for (const size of [32, 44])
      assert.equal(
        skillIcon(id, size),
        small.replace('width="17" height="17"', `width="${size}" height="${size}"`)
      )
    assert.ok(!icons.has(small), id)
    icons.add(small)
  }
})
