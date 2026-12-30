import { test } from 'node:test'
import assert from 'node:assert/strict'
import { journey, saveManager } from './saveManager.js'
import { gameManager } from './gameManager.js'

const key = 'emberbound.v1'
function storage(t) {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  const records = new Map([
    ['emberbound.audio.v1', 'audio'],
    ['other', 'untouched'],
  ])
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key) => records.get(key) ?? null,
      setItem: (key, value) => records.set(key, value),
    },
  })
  t.after(() => {
    if (descriptor) Object.defineProperty(globalThis, 'localStorage', descriptor)
    else delete globalThis.localStorage
  })
  saveManager.load()
  return records
}

test('full reset supersedes pending autosaves and preserves only sound preferences', (t) => {
  const records = storage(t)
  gameManager.maxWave = 330
  journey.muted = false
  journey.trophies = [5, 10]
  saveManager.save()
  assert.equal(saveManager.resetProgress(), true)
  assert.equal(saveManager.resetProgress(), false)
  saveManager.save()
  const fresh = JSON.parse(records.get(key))
  assert.deepEqual(fresh.game, {})
  assert.deepEqual(fresh.state, {})
  assert.deepEqual(fresh.journey, { muted: false })
  assert.equal(records.get('emberbound.audio.v1'), 'audio')
  assert.equal(records.get('other'), 'untouched')
})

test('a stale tab cannot restore its run after a reset in another tab', (t) => {
  const records = storage(t)
  saveManager.save()
  const next = JSON.stringify({ resetId: 1, game: { wave: 1 }, state: {} })
  records.set(key, next)
  saveManager.save()
  assert.equal(records.get(key), next)
  saveManager.load()
  saveManager.save()
  assert.equal(JSON.parse(records.get(key)).resetId, 1)
})

test('storage failure leaves the running campaign writable and intact', (t) => {
  const records = storage(t)
  gameManager.maxWave = 42
  saveManager.save()
  const original = records.get(key)
  const blocked = t.mock.method(localStorage, 'setItem', () => {
    throw new Error('storage unavailable')
  })
  assert.equal(saveManager.resetProgress(), false)
  assert.equal(records.get(key), original)
  blocked.mock.restore()
  gameManager.maxWave++
  saveManager.save()
  assert.equal(JSON.parse(records.get(key)).game.maxWave, 43)
})
