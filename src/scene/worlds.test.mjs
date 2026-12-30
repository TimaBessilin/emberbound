import test from 'node:test'
import assert from 'node:assert/strict'
import { drawValley } from './worlds/valley.js'
import { drawDepths } from './worlds/depths.js'
import { drawCrag, drawLip } from './worlds/crag.js'
import { breeze } from './worlds/breeze.js'

import { landscapeTime } from './island.js'
import { camera } from '../ui/panorama.js'

const loop = 9600

test('all terrain layers advance once per frame and stop for reduced motion', () => {
  const ticks = new Set()
  for (let t = 0; t < loop; t += 16) {
    ticks.add(landscapeTime(t, false))
    assert.equal(landscapeTime(t + loop, false), landscapeTime(t, false))
    assert.equal(landscapeTime(t, true), 0)
  }
  assert.equal(ticks.size, 192)
})

test('the live panorama follows the road instead of the workbench or the viewport centre', () => {
  for (const [width, height, left, span] of [
    [375, 667, 12, 351],
    [1440, 900, 43, 893],
    [2560, 1080, 590, 948],
  ]) {
    const stage = { left, width: span, top: 198 }
    const view = camera(stage, width, height)
    const scrolled = camera({ ...stage, top: 18 }, width, height)
    assert.equal(view.artW, view.artH * 2)
    assert.ok(Math.abs((view.x + view.artW / 2) * width / view.w - (left + span / 2)) < 4)
    assert.ok(Math.abs((view.y - scrolled.y) * height / view.h - 180) < 4)
    assert.equal(view.x, scrolled.x)
  }
})

// Record draw commands on the native grid. Render the same time before and
// after a seek to ensure caching and pseudo-random scenery never affect it.
test('background and terrain animate independently, seek deterministically and loop together', (t) => {
  const gradient = () => ({ addColorStop() {} })
  function context(runs) {
    return {
      save() {},
      restore() {},
      createLinearGradient: gradient,
      createRadialGradient: gradient,
      drawImage(image, ...args) {
        runs?.push([image.width, image.height, ...args])
      },
      fillRect(...rect) {
        runs?.push([this.fillStyle, ...rect])
      },
    }
  }
  const prev = globalThis.document
  globalThis.document = { createElement: () => ({ getContext: () => context() }) }
  t.after(() => {
    if (prev) globalThis.document = prev
    else delete globalThis.document
  })
  for (const zone of [0, 1, 2, 3, 4]) {
    const sample = (fn, time) => {
      const runs = []
      fn(context(runs), zone, time)
      return JSON.stringify(runs)
    }
    const land = (c, z, t) => {
      drawCrag(c, z, t)
      drawLip(c, z, t)
      breeze(c, z, t)
    }
    for (const draw of [zone < 2 ? drawValley : drawDepths, land]) {
      const start = sample(draw, 0)
      const middle = sample(draw, 2300)
      assert.notEqual(start, middle)
      assert.equal(sample(draw, loop), start)
      assert.equal(sample(draw, 2300), middle)
    }
  }
})
