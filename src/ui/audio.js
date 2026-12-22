// Playback only. The local server lists installed audio files. No API
// keys, remote audio requests or synthesized fallback belong in the client.
const files = {
  music: { channel: 'music', level: 0.58, loop: true },
  fire: { channel: 'effects', level: 0.23, loop: true },
  forge: { channel: 'effects', level: 0.45, gap: 280 },
  hit: { channel: 'effects', level: 0.2, gap: 410 },
  win: { channel: 'effects', level: 0.48, gap: 700 },
  ui: { channel: 'effects', level: 0.16, gap: 135 },
}
const storageKey = 'emberbound.audio.v1'
const volumes = { music: 34, effects: 47 }
const clamp = (value) => Math.round(Math.max(0, Math.min(100, value)))
try {
  const saved = JSON.parse(window.localStorage.getItem(storageKey))
  // Keep both user-selected levels when migrating the former three-slider mixer.
  // The retired fire setting cannot turn the effects bus back on.
  for (const key of Object.keys(volumes)) {
    if (Number.isFinite(saved?.[key])) volumes[key] = clamp(saved[key])
  }
} catch {
  // Private browsing can disable storage.
}

const installed = new Set()
const buses = new Map()
const clips = new Map()
const lastPlayed = new Map()
const active = new Set()
let context
let muted = false
let catalogReady = false
let generation = 0

export const getVolumes = () => ({ ...volumes })

export function setVolume(channel, value) {
  if (!Object.hasOwn(volumes, channel) || !Number.isFinite(Number(value))) return
  volumes[channel] = clamp(value)
  const gain = buses.get(channel)?.gain
  if (gain) {
    if (volumes[channel] === 0 && gain.setValueAtTime) {
      gain.cancelScheduledValues(context.currentTime)
      gain.setValueAtTime(0, context.currentTime)
    } else gain.setTargetAtTime(volumes[channel] / 100, context.currentTime, 0.025)
  }
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(volumes))
  } catch {
    // Keep the current mix for this visit.
  }
}

export function hasAudio(channel) {
  if (!channel) return installed.size > 0
  return installed.has(channel) || [...installed].some((name) => files[name].channel === channel)
}

function announce() {
  window.dispatchEvent(new Event('audio-ready'))
}

async function scan() {
  try {
    const response = await fetch('./audio.json')
    const names = response.ok ? await response.json() : []
    for (const name of names) {
      if (typeof name === 'string' && Object.hasOwn(files, name)) installed.add(name)
    }
  } catch {
    // A missing catalog is a valid silent build.
  }
  catalogReady = true
  announce()
  if (context) loadClips()
}

function play(name, buffer) {
  const file = files[name]
  const source = context.createBufferSource()
  const trim = context.createGain()
  trim.gain.value = file.level
  source.buffer = buffer
  source.loop = !!file.loop
  source.connect(trim)
  trim.connect(buses.get(file.channel))
  if (!file.loop) {
    active.add(source)
    source.onended = () => {
      active.delete(source)
      source.disconnect()
      trim.disconnect()
    }
  }
  source.start()
}

async function load(name) {
  try {
    const response = await fetch('./assets/audio/' + name + '.mp3')
    if (!response.ok) throw new Error()
    const buffer = await context.decodeAudioData(await response.arrayBuffer())
    if (files[name].loop) play(name, buffer)
    return buffer
  } catch {
    installed.delete(name)
    announce()
    return null
  }
}

function loadClips() {
  for (const name of installed) {
    if (!clips.has(name)) clips.set(name, load(name))
  }
}

function syncPlayback(forceResume = false) {
  if (!context) return
  if (document.hidden || muted) {
    // Preserve loop positions but never replay an old impact after returning.
    generation++
    for (const sound of active) sound.stop()
    active.clear()
    lastPlayed.clear()
    context.suspend().catch(() => {})
  } else if (forceResume || context.state !== 'running') {
    context.resume().catch(() => {})
  }
}

export function setMuted(value) {
  muted = !!value
  syncPlayback(true)
}

// Called from a click or tap. Browsers require a direct user gesture.
export function unlockSound() {
  if (muted || document.hidden || (catalogReady && !hasAudio())) return
  if (!context) {
    try {
      const Audio = window.AudioContext || window.webkitAudioContext
      context = new Audio()
      for (const [channel, volume] of Object.entries(volumes)) {
        const bus = context.createGain()
        bus.gain.value = volume / 100
        bus.connect(context.destination)
        buses.set(channel, bus)
      }
    } catch {
      context = null
      return
    }
    loadClips()
  }
  syncPlayback()
}

export function strike(type) {
  const name = type === 'heal' ? 'ui' : type
  if (muted || document.hidden || !volumes.effects || !clips.has(name) || files[name].loop) return
  const now = performance.now()
  if (now - (lastPlayed.get(name) ?? -Infinity) < files[name].gap) return
  // Equipping a newly forged piece also raises the UI event. Let the anvil
  // carry that gesture so it does not sound like two simultaneous clicks.
  if (name !== 'ui') lastPlayed.set('action', now)
  lastPlayed.set(name, now)
  const current = generation
  clips.get(name).then((buffer) => {
    if (!buffer || generation !== current || !volumes.effects || performance.now() - now > 230) return
    if (name === 'ui' && now - lastPlayed.get('action') < 90) return
    if (context.state === 'running') play(name, buffer)
  })
}

document.addEventListener('visibilitychange', () => syncPlayback(true))
scan()
