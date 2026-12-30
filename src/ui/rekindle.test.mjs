import test from 'node:test'
import assert from 'node:assert/strict'
import { gameManager as game } from '../core/gameManager.js'
import { bestiary } from '../core/bestiary.js'
import { blueprints } from '../core/blueprints.js'
import { BLOOD_REWARD, rekindle } from '../core/reforgeJourney.js'
import { presets } from '../items/presets.js'
import { itemBox } from '../items/itemBox.js'
import { equipmentManager as gear } from '../items/equipmentManager.js'
import { generateUnique } from '../items/itemData.js'
import { BLOOD_MOVES } from '../combat/bossMechanics.js'
import { confirmFire, getDraft, hearthView, pickDraft, rekindleButton, resetDraft, resetLeave } from './rekindle.js'

const blank = { legacy: null, hunt: null, route: null, preset: null, shortcut: false }

test('all four roads open on the first return, hunts wait until the second', () => {
  game.maxWave = 331
  blueprints.loadState({ taught: ['emberblade'] })
  bestiary.observe(265, true)
  rekindle.loadState()
  resetDraft()
  const first = confirmFire(false)
  assert.match(first, /plan:legacy-emberblade/)
  assert.doesNotMatch(first, /plan:hunt-|plan:road-|plan:legacy-hammer/)
  assert.equal(first.match(/data-do="plan:route-/g).length, 4)
  for (const key of ['legacy-hammer', 'hunt-lord', 'road-220', 'route-none', 'preset-0']) pickDraft(key)
  assert.deepEqual(getDraft(), blank)
  pickDraft('route-iron')
  assert.equal(getDraft().route, 'iron')
  assert.match(confirmFire(false), /class="road-risk">Enemy attack \+40%/)
  assert.match(confirmFire(false), /<b>\+30% boss essence<\/b>/)
  pickDraft('route-hollow')
  assert.equal(getDraft().route, 'hollow')
  assert.match(confirmFire(false), /class="road-risk">Half healing in combat/)
  assert.match(confirmFire(false), /<b>\+30% quest tokens<\/b>/)
  pickDraft('route-standard')
  assert.doesNotMatch(confirmFire(false), /class="road-risk"/)
  assert.deepEqual(getDraft(), blank)
  rekindle.loadState({ count: 1 })
  assert.match(confirmFire(false), /plan:hunt-lord/)
  assert.doesNotMatch(confirmFire(false), /plan:road-/)
})

test('preview each Blood ability and start point without spending a second time', () => {
  game.maxWave = 331
  resetDraft()
  blueprints.loadState({ taught: ['emberblade'] })
  bestiary.observe(265, true)
  rekindle.loadState({ count: 1, embers: 5 })
  assert.match(hearthView(false), /data-do="coal:shortcut"/)
  assert.ok(rekindle.buy('shortcut'))
  assert.match(hearthView(false), /Owned/)
  const state = rekindle.getSerializableState()
  for (const key of ['legacy-emberblade', 'hunt-lord', 'road-220', 'route-blood']) pickDraft(key)
  assert.deepEqual(getDraft(), { ...blank, legacy: 'emberblade', hunt: 'lord', shortcut: true, route: 'blood' })
  const dialog = confirmFire(false)
  assert.match(dialog, /Start at wave 220[\s\S]*\+3\s*<\/button>/)
  assert.match(dialog, /Dark Knight, wave 220/)
  assert.match(dialog, /class="road-risk">Extra boss abilities/)
  assert.ok(dialog.includes('+' + BLOOD_REWARD + ' embers for clearing 900'))
  assert.doesNotMatch(dialog, /Trial|Ashen|return to wave 90|−2 embers/)
  assert.match(confirmFire(true), /data-do="ignite" disabled/)
  const previews = new Set()
  for (let i = 0; i < 6; i++) {
    pickDraft('boss-' + i)
    const html = confirmFire(false)
    for (const move of Object.values(BLOOD_MOVES)) if (html.includes(move.hint)) previews.add(move.name)
  }
  assert.equal(previews.size, 6)
  for (const key of ['legacy-emberblade', 'hunt-none', 'road-1', 'route-standard']) pickDraft(key)
  assert.deepEqual(getDraft(), blank)
  pickDraft('road-220')
  resetDraft()
  assert.match(confirmFire(false), /Start at wave 1[\s\S]*\+3\s*<\/button>/)
  assert.deepEqual(rekindle.getSerializableState(), state)
})

test('saved outfits are previews until ignition, missing gear is never selectable', () => {
  game.maxWave = 331
  resetDraft()
  rekindle.loadState()
  gear.clearAll()
  itemBox.clearAll()
  const item = generateUnique('emberblade')
  presets.loadState({ entries: [{ id: null, outfit: { leftHand: item } }] })
  assert.match(confirmFire(false), /Missing gear/)
  pickDraft('preset-0')
  assert.equal(getDraft().preset, null)
  itemBox.add(item)
  blueprints.loadState({ taught: ['emberblade', 'daggers'] })
  pickDraft('legacy-emberblade')
  assert.equal(getDraft().legacy, 'emberblade')
  pickDraft('preset-0')
  assert.equal(getDraft().legacy, null)
  pickDraft('legacy-emberblade')
  assert.equal(getDraft().legacy, null)
  assert.match(confirmFire(false), /disabled aria-label="Emberblade, equipped"/)
  assert.match(confirmFire(false), /Emberblade is equipped/)
  pickDraft('legacy-daggers')
  assert.equal(getDraft().legacy, 'daggers')
  pickDraft('preset-current')
  assert.equal(getDraft().legacy, 'daggers')
  pickDraft('preset-0')
  assert.equal(getDraft().legacy, 'daggers')
  pickDraft('prepare')
  pickDraft('routes')
  assert.equal(getDraft().preset, 0)
  assert.equal(gear.getSlot('leftHand'), null)
  itemBox.clearAll()
  assert.match(confirmFire(false), /data-do="ignite" disabled/)
  pickDraft('preset-current')
  assert.equal(getDraft().preset, null)
  presets.loadState()
})

test('leaving a special road takes explicit confirmation and closing the page cancels it', () => {
  rekindle.loadState({ count: 1, route: 'blood' })
  resetLeave()
  assert.match(hearthView(false), /Blood Road/)
  assert.match(hearthView(false), /class="road-risk">Extra boss abilities/)
  assert.doesNotMatch(hearthView(false), /data-do="leaveRoute"/)
  pickDraft('leave')
  assert.match(hearthView(false), /data-do="leaveRoute"/)
  assert.match(hearthView(true), /data-do="leaveRoute" disabled/)
  pickDraft('stay')
  assert.doesNotMatch(hearthView(false), /data-do="leaveRoute"/)
  pickDraft('leave')
  resetLeave()
  assert.doesNotMatch(hearthView(false), /data-do="leaveRoute"/)
  assert.equal(rekindle.route, 'blood')
})

test('wallet lights up only for usable tempers, unchosen runes or a new journey', () => {
  game.maxWave = 90
  game.scraps = 9
  rekindle.loadState({ count: 1, legacy: 'emberblade' })
  assert.doesNotMatch(rekindleButton(), /kindled/)
  assert.match(hearthView(false), /data-do="temper:heal" disabled/)
  game.scraps = 10
  assert.match(rekindleButton(), /kindled/)
  assert.match(hearthView(false), /Power \+25%/)
  assert.ok(rekindle.temper('power'))
  assert.doesNotMatch(rekindleButton(), /kindled/)
  assert.match(hearthView(false), /\+25% imprint damage/)
  rekindle.loadState({ count: 3, ashBlessing: true, runeReady: true })
  assert.match(rekindleButton(), /kindled/)
  assert.match(hearthView(false), /Ash blessing/)
  assert.equal(hearthView(false).match(/data-do="rune:/g).length, 3)
  assert.ok(rekindle.chooseRune('might'))
  assert.doesNotMatch(rekindleButton(), /kindled/)
  assert.match(hearthView(false), /Attack rune/)
  game.maxWave = 331
  assert.match(rekindleButton(), /kindled/)
  assert.doesNotMatch(confirmFire(false), /plan:hunt-/)
  assert.match(confirmFire(false), /use your rune/)
  assert.equal(hearthView(false).match(/data-do="coal:/g).length, 6)
})
