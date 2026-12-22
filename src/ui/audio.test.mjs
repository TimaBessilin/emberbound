import test from 'node:test'
import assert from 'node:assert/strict'

// Only metadata and timing are tested. These doubles neither generate nor play audio.
async function fixture(t, catalog, saved) {
  const win = new EventTarget()
  const doc = new EventTarget()
  const storage = new Map([['emberbound.audio.v1', JSON.stringify(saved)]])
  win.localStorage = { getItem: (k) => storage.get(k), setItem: (k, v) => storage.set(k, v) }
  const requests = []
  const starts = []
  const contexts = []
  win.AudioContext = class {
    state = 'suspended'
    currentTime = 0
    buses = []
    constructor() {
      contexts.push(this)
    }
    createGain() {
      const gain = {
        setTargetAtTime(value) {
          this.value = value
        },
      }
      this.buses.push(gain)
      return { gain, connect() {}, disconnect() {} }
    }
    createBufferSource() {
      return {
        connect(trim) {
          this.trim = trim
        },
        disconnect() {},
        start() {
          starts.push(this)
        },
        stop() {
          this.stopped = true
          this.onended?.()
        },
      }
    }
    async decodeAudioData(url) {
      if (url.endsWith('win.mp3')) throw new Error('invalid audio')
      return url
    }
    async suspend() {
      this.state = 'suspended'
    }
    async resume() {
      this.state = 'running'
    }
  }
  const fetch = async (url) => {
    requests.push(url)
    return { ok: true, json: async () => catalog, arrayBuffer: async () => url }
  }
  for (const [key, value] of Object.entries({ window: win, document: doc, fetch })) {
    const old = Object.getOwnPropertyDescriptor(globalThis, key)
    Object.defineProperty(globalThis, key, { configurable: true, value })
    t.after(() => {
      if (old) Object.defineProperty(globalThis, key, old)
      else delete globalThis[key]
    })
  }
  const ready = new Promise((resolve) => win.addEventListener('audio-ready', resolve, { once: true }))
  const audio = await import('./audio.js?test=' + encodeURIComponent(t.name))
  await ready
  return { audio, storage, starts, contexts, doc, requests }
}

const flush = () => new Promise((resolve) => setImmediate(resolve))

test('empty or unrecognized audio catalog makes no media requests and opens no context', async (t) => {
  const { audio, requests, contexts } = await fixture(t, [
    '../missing',
    'https://example.invalid/clip',
    'constructor',
  ])
  assert.equal(audio.hasAudio(), false)
  audio.unlockSound()
  audio.strike('hit')
  await flush()
  assert.deepEqual(requests, ['./audio.json'])
  assert.equal(contexts.length, 0)
})

test('one gesture starts only installed loops, ignores corrupt files and throttles impacts', async (t) => {
  const { audio, requests, starts, contexts } = await fixture(t, [
    'music',
    'fire',
    'hit',
    'win',
    'forge',
    'ui',
  ])
  assert.deepEqual(audio.getVolumes(), { music: 34, effects: 47 })
  assert.equal(audio.hasAudio('effects'), true)
  assert.deepEqual(requests, ['./audio.json'])
  audio.strike('hit')
  assert.equal(contexts.length, 0)
  audio.unlockSound()
  audio.unlockSound()
  await flush()
  assert.equal(contexts.length, 1)
  assert.equal(requests.length, 7)
  assert.equal(audio.hasAudio('win'), false)
  assert.equal(starts.filter((s) => s.loop).length, 2)
  assert.equal(starts.find((s) => s.buffer.endsWith('/fire.mp3')).trim.gain.value, 0.23)
  audio.strike('hit')
  audio.strike('hit')
  audio.strike('heal')
  audio.strike('forge')
  audio.strike('win')
  await flush()
  assert.deepEqual(
    starts.filter((s) => !s.loop).map((s) => s.buffer),
    ['./assets/audio/hit.mp3', './assets/audio/forge.mp3']
  )
})

test('mute and tab visibility stop effects while preserving ambient position', async (t) => {
  const { audio, contexts, starts, doc } = await fixture(t, ['fire', 'hit'])
  audio.setMuted(true)
  audio.unlockSound()
  assert.equal(contexts.length, 0)
  audio.setMuted(false)
  audio.unlockSound()
  await flush()
  audio.strike('hit')
  await flush()
  assert.equal(starts.length, 2)
  doc.hidden = true
  doc.dispatchEvent(new Event('visibilitychange'))
  assert.equal(contexts[0].state, 'suspended')
  assert.equal(starts[1].stopped, true)
  audio.strike('hit')
  audio.setMuted(true)
  doc.hidden = false
  doc.dispatchEvent(new Event('visibilitychange'))
  assert.equal(contexts[0].state, 'suspended')
  audio.setMuted(false)
  assert.equal(contexts[0].state, 'running')
  await flush()
  assert.equal(starts.length, 2)
  assert.equal(starts[0].stopped, undefined)
})

test('channel levels persist independently of gameplay with invalid settings clamped', async (t) => {
  const { audio, contexts, storage, starts } = await fixture(t, ['hit'], {
    music: -2,
    fire: 400,
    effects: null,
  })
  assert.deepEqual(audio.getVolumes(), { music: 0, effects: 47 })
  audio.unlockSound()
  await flush()
  audio.setVolume('music', '38')
  audio.setVolume('fire', 18)
  audio.setVolume('effects', 0)
  audio.setVolume('effects', 'invalid')
  audio.strike('hit')
  await flush()
  assert.equal(starts.length, 0)
  assert.deepEqual(
    contexts[0].buses.map((b) => b.value),
    [0.38, 0]
  )
  assert.deepEqual(JSON.parse(storage.get('emberbound.audio.v1')), { music: 38, effects: 0 })
})
