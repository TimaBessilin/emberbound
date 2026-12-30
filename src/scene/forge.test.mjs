import assert from 'node:assert/strict'
import test from 'node:test'
import { drawSmith } from './forge/smith.js'
import { drawCaravan, drawRigging } from './forge/caravan.js'
import {
  rolls,
  impacts,
  period,
  atTime,
  poseAt,
  smithPose,
  pattern,
  autoTime,
  orderTime,
  strikeTimes,
  appraisal,
  workshopTier,
} from './forge/forging.js'
import { ItemType, UNIQUE_ITEMS } from '../items/itemData.js'
import { paintItem } from '../ui/armory.js'

test('the 46 poses, sprite data, grounding and hammer contacts agree', () => {
  const seen = new Set()
  for (const f of rolls.reel) {
    const pixels = Array(80 * 84).fill(null)
    drawSmith(
      {
        fillRect(x, y, w, h) {
          assert.ok([x, y, w, h].every(Number.isInteger))
          assert.ok(x >= 72 && x + w <= 152 && y >= 22 && y < 106 && h === 1)
          assert.match(this.fillStyle, /^#[a-f0-9]{6}$/)
          for (let u = x; u < x + w; u++) pixels[(y - 22) * 80 + u - 72] = this.fillStyle
        },
      },
      f
    )
    const at = (x, y) => pixels[(y - 22) * 80 + x - 72]
    seen.add(pixels.join())
    assert.ok(at(91, 103) && at(106, 103))
    const contact = impacts[f.clip]
    assert.equal(Boolean(at(134, 78)), f.i === contact)
    assert.ok(!at(134, 79))
    if (f.clip === 'finish' && f.i >= 2 && f.i <= 7) for (let y = 31; y <= 79; y++) assert.ok(!at(134, y))
  }
  assert.equal(seen.size, 46)
})
test('one complete cycle loops with both contacts locked to the first frame of impact', () => {
  assert.equal(period, 4800)
  for (const f of rolls.reel) {
    const pose = poseAt(f)
    assert.deepEqual(atTime(f.time + period), pose)
    assert.equal(atTime(f.time + f.duration - 1).i, f.i)
    assert.equal(pose.contact === 0, impacts[f.clip] === f.i)
    if (f.i === impacts[f.clip]) assert.equal(atTime(f.time - 1).contact, Infinity)
  }
})
test('each workshop tier has distinct geometry and looping moving parts inside the sprite', () => {
  const paintings = new Set()
  function sample(level, t) {
    const runs = []
    const c = {
      fillRect(x, y, w, h) {
        assert.ok(x >= 0 && y >= 0 && x + w <= 192 && y + h <= 128)
        runs.push([x, y, w, h, this.fillStyle])
      },
    }
    if (t === undefined) drawCaravan(c, level)
    else drawRigging(c, level, t, 0)
    return JSON.stringify(runs)
  }
  for (const level of [1, 2, 3]) {
    paintings.add(sample(level))
    assert.equal(sample(level, 100), sample(level, period + 100))
    assert.notEqual(sample(level, 100), sample(level, 1300))
  }
  assert.equal(paintings.size, 3)
})
test('manual orders preserve both studio windups and the full appraisal', () => {
  const seen = new Set()
  const contacts = []
  for (let t = 0; t < orderTime; t += 0.5) {
    const pose = smithPose(0, t)
    seen.add(pose.clip + '/' + pose.i)
    if (pose.contact === 0) contacts.push(t)
  }
  assert.deepEqual(
    [...seen],
    rolls.reel.filter((f) => f.clip !== 'idle').map((f) => f.key)
  )
  assert.deepEqual(contacts, strikeTimes)
  assert.equal(smithPose(0, appraisal).clip, 'finish')
  assert.equal(smithPose(0, orderTime).clip, 'idle')
  assert.equal(orderTime, 3600)
  assert.deepEqual(contacts, [390, 1685])
  for (let t = 0; t < period * 2; t += 9) {
    assert.notEqual(smithPose(t).clip, 'finish')
    assert.deepEqual(smithPose(t, Infinity, true), smithPose(0, Infinity, true))
  }
  assert.deepEqual(smithPose(0, 1, true), smithPose(0, 900, true))
  assert.equal(smithPose(0, 1, true).clip, 'finish')
})
test('forge level selects the wagon, and the actual order selects the finished silhouette', () => {
  assert.deepEqual([1, 3, 4, 9, 10, 20, 200].map(workshopTier), [1, 1, 2, 2, 3, 3, 3])
  assert.equal(pattern(null), null)
  const patterns = [
    ...Object.keys(ItemType).map((type) => pattern({ type })),
    ...Object.entries(UNIQUE_ITEMS).map(([unique, item]) => pattern({ type: item.type, unique })),
  ]
  const icons = new Set()
  for (const key of patterns) {
    const pixels = []
    paintItem(
      {
        fillRect(x, y, w, h) {
          assert.ok(x >= 0 && x + w <= 36 && y >= 0 && y + h <= 40)
          pixels.push([x, y, w, h, this.fillStyle])
        },
      },
      key
    )
    assert.ok(pixels.length > 0)
    icons.add(JSON.stringify(pixels))
  }
  assert.equal(icons.size, patterns.length)
})

test('auto forge uses one unhurried strike and shows the item before the next tick', () => {
  const poses = new Set()
  assert.equal(autoTime, 2000)
  for (let ms = 0; ms < autoTime; ms++) {
    const pose = smithPose(0, ms, false, true)
    poses.add(pose.clip + '/' + pose.i)
    if (ms < 950) assert.deepEqual(pose, smithPose(0, ms))
  }
  assert.deepEqual(
    [...poses],
    [...rolls.work, ...rolls.finish].map((f) => f.key)
  )
  assert.equal(smithPose(0, autoTime, false, true).clip, 'idle')
})
