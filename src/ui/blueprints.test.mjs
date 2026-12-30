import test from 'node:test'
import assert from 'node:assert/strict'
import { recipeCost } from '../items/forgeService.js'
import { blueprintBook } from './blueprints.js'

const render = (draft, auto = false) => blueprintBook({
  draft, cost: recipeCost(draft), auto,
  entries: [{ id: 'emberblade', unlocked: true, mastery: 0 }],
})

test('the book only browses blueprints, with one selection per page', () => {
  for (const [draft, catalog] of [['emberblade', 'relic'], ['helmet', 'gear']]) {
    const html = render(draft)
    assert.deepEqual([...html.matchAll(/bookMode:(\w+)/g)].map(m => m[1]), ['relic', 'gear'])
    assert.ok(html.includes('bookMode:' + catalog + '" aria-pressed="true"'))
    assert.ok(html.includes('preview:' + draft + '" aria-pressed="true"'))
    assert.equal(html.match(/preview:\w+" aria-pressed="true"/g).length, 1)
    assert.doesNotMatch(html, /preview:random|pattern:random|make:/)
    assert.ok(html.includes('data-do="pattern:' + draft + '"'))
  }
})

test('selecting a blueprint makes the auto forge pause explicit', () => {
  assert.match(render('helmet', true), /Pauses auto forge/)
  assert.doesNotMatch(render('helmet'), /Pauses auto forge/)
})
