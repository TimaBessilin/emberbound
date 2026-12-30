import { LAST_WAVE } from './balance.js'
import { bestiary } from './bestiary.js'
import { blueprints } from './blueprints.js'
import { rekindle } from './reforgeJourney.js'
import { gameManager } from './gameManager.js'
import { seedPrng, getPrngSeed } from './prng.js'
import { equipmentManager } from '../items/equipmentManager.js'
import { questManager } from '../quests/questManager.js'
import { upgradeManager } from './upgradeManager.js'
import { tokenTreeManager } from './tokenTreeManager.js'
import { skillTreeManager } from './skillTreeManager.js'
import { heroLevelManager } from './heroLevelManager.js'
import { classManager } from './classManager.js'

import { itemBox } from '../items/itemBox.js'
import { presets } from '../items/presets.js'
import { autoForgeSettings } from '../items/forgeService.js'

const SAVE_KEY = 'emberbound.v1'
export const journey = {
  lesson: 0,
  trophies: [],
  auto: false,
  muted: true,
  failed: 0,
  pending: null,
  lastVisit: Date.now(),
  finished: false,
}
const systems = {
  bestiary,
  blueprints,
  rekindle,
  equipmentManager,
  questManager,
  upgradeManager,
  tokenTreeManager,
  skillTreeManager,
  heroLevelManager,
  classManager,
  itemBox,
  presets,
}
const numbers = [
  'wave',
  'maxWave',
  'scraps',
  'essence',
  'tokens',
  'forgeLevel',
  'luckyForgeCharges',
  'pityCounter',
]

// Change the generation and discard the entire run in one storage write.
// Pagehide, queued autosaves and another tab must not restore the old run.
let resetId = 0
let retired = false
let lastWritten
function newerRun() {
  const current = localStorage.getItem(SAVE_KEY)
  return current && current !== lastWritten && (JSON.parse(current).resetId || 0) !== resetId
}

function resetProgress() {
  if (retired) return false
  try {
    const fresh = {
      resetId: resetId + 1,
      game: {},
      state: {},
      journey: { muted: journey.muted },
      seed: Date.now(),
    }
    localStorage.setItem(SAVE_KEY, JSON.stringify(fresh))
    retired = true
    return true
  } catch {
    return false
  }
}

function save() {
  if (retired) return
  journey.lastVisit = Date.now()
  const game = Object.fromEntries(numbers.map((k) => [k, gameManager[k]]))
  game.roadCleared = gameManager.roadCleared
  game.failedBosses = [...gameManager.failedBosses]
  const state = Object.fromEntries(
    Object.entries(systems).map(([key, sys]) => [key, sys.getSerializableState()])
  )
  const filters = { ...autoForgeSettings, discardTiers: [...autoForgeSettings.discardTiers] }
  try {
    if (newerRun()) return
    const raw = JSON.stringify({
      resetId, game, state, filters, journey, seed: getPrngSeed(), farm: gameManager.farmMode,
    })
    localStorage.setItem(SAVE_KEY, raw)
    lastWritten = raw
  } catch {
    document.body.classList.add('save-error')
  }
}
function restoreBossProgress(data) {
  // Earlier saves used "farm" for both an untouched gate and a defeat.
  // Only a recorded loss means the player chose to wait for a rematch.
  const { wave, maxWave } = gameManager
  const losses = Array.isArray(data.game.failedBosses)
    ? data.game.failedBosses
    : [data.journey?.failed]
  gameManager.failedBosses.clear()
  for (const n of losses) {
    if (Number.isSafeInteger(n) && n > 0 && n <= maxWave && gameManager.isBossWave(n))
      gameManager.failedBosses.add(n)
  }
  if (gameManager.roadCleared) gameManager.failedBosses.delete(LAST_WAVE)
  const failed = gameManager.failedBosses.has(wave)
  // If this wave has a loss but farming stopped, the player had pressed
  // Rematch. Restart both fighters at full health, without paying out a win.
  gameManager.retryWave = failed && data.farm?.active === false ? wave : 0
  if (failed && !gameManager.retryWave) gameManager.enterFarmMode(wave)
  else if (gameManager.farmMode.active) gameManager.exitFarmMode()
}

function load() {
  try {
    const raw = localStorage.getItem(SAVE_KEY)
    retired = false
    lastWritten = raw
    resetId = 0
    if (!raw) return
    const data = JSON.parse(raw)
    resetId = data.resetId || 0
    for (const key of numbers)
      if (Number.isSafeInteger(data.game[key]) && data.game[key] >= 0) gameManager[key] = data.game[key]
    // Honor already-earned embers for this trip. Keep historical records beyond
    // the new endpoint, but do not spawn an out-of-campaign encounter.
    const best = Math.max(gameManager.wave, gameManager.maxWave)
    const previous = (data.state.rekindle ??= {})
    if (data.game.roadCleared == null && best > 140) previous.legacyRun = true
    if (best > LAST_WAVE) previous.bestWave = Math.max(previous.bestWave || 0, best)
    gameManager.maxWave = Math.min(best, LAST_WAVE)
    gameManager.wave = Math.min(gameManager.wave, LAST_WAVE)
    gameManager.roadCleared = best > LAST_WAVE || (best === LAST_WAVE && data.game.roadCleared === true)
    seedPrng(data.seed)
    for (const [key, sys] of Object.entries(systems)) {
      if (sys === blueprints && blueprints.needsMigration(data.state.blueprints)) blueprints.migrate(data)
      else if (sys === presets || data.state[key]) sys.loadState(data.state[key])
    }
    if (!data.state.bestiary)
      bestiary.migrate(rekindle.bestWave, data.journey?.trophies, gameManager.roadCleared)
    Object.assign(journey, data.journey)
    delete journey.autoOpen // Retire the old lock setting on the next save.
    journey.finished = gameManager.roadCleared
    Object.assign(autoForgeSettings, data.filters, { discardTiers: new Set(data.filters?.discardTiers) })
    restoreBossProgress(data)
  } catch {
    document.body.classList.add('save-error')
  }
}
// One allowance of camp income per absence. Never skip encounters, craft over
// the player's choice or collect boss currency in the background.
export function restReward(elapsed, wave, room) {
  const seconds = Math.min(4 * 3600, Math.floor(elapsed / 1000))
  if (seconds < 60) return null
  const shifts = Math.floor(seconds / 60)
  const rate = Math.ceil(Math.max(1, wave - 1) / 5)
  return {
    minutes: shifts,
    scraps: Math.max(0, Math.min(room, shifts * rate)),
    xp: Math.min(120, shifts) * rate,
  }
}
function offline() {
  const reward = restReward(
    Date.now() - journey.lastVisit,
    gameManager.wave,
    gameManager.maxScraps - gameManager.scraps
  )
  if (reward) {
    const factor = 1 + upgradeManager.getEffect('xpBonus') / 100
    gameManager.addScraps(reward.scraps)
    heroLevelManager.addXp(reward.xp)
    reward.xp = Math.floor(reward.xp * factor)
    save()
  }
  return reward
}
function startAutoSave() {
  const unsubscribe = []
  let queued = false
  function schedule() {
    if (queued) return
    queued = true
    queueMicrotask(() => {
      queued = false
      save()
    })
  }
  for (const key of [
    'waveChanged',
    'enemySpawned',
    'tokensChanged',
    'essenceChanged',
    'forgeLevelChanged',
    'scrapsChanged',
    'farmModeChanged',
    'heroLevelChanged',
    'equipChanged',
  ])
    unsubscribe.push(gameManager.on(key, schedule))
  for (const [sys, key] of [
    [questManager, 'questUpdated'],
    [upgradeManager, 'upgradesChanged'],
    [tokenTreeManager, 'treeChanged'],
    [skillTreeManager, 'treeChanged'],
    [classManager, 'classChanged'],
    [blueprints, 'changed'],
    [rekindle, 'changed'],
    [itemBox, 'changed'],
    [presets, 'changed'],
  ])
    unsubscribe.push(sys.on(key, schedule))
  function checkReset() {
    if (retired) return
    try {
      if (newerRun()) {
        retired = true
        window.location.reload()
      }
    } catch {
      document.body.classList.add('save-error')
    }
  }
  const changed = (e) => {
    if (e.key === SAVE_KEY) checkReset()
  }
  const restored = (e) => {
    if (e.persisted) checkReset()
  }
  window.addEventListener('storage', changed)
  window.addEventListener('pageshow', restored)
  window.addEventListener('pagehide', save)
  const visibility = () => {
    if (document.hidden) save()
  }
  document.addEventListener('visibilitychange', visibility)
  const page = window,
    doc = document
  return () => {
    unsubscribe.forEach((off) => off())
    page.removeEventListener('storage', changed)
    page.removeEventListener('pageshow', restored)
    page.removeEventListener('pagehide', save)
    doc.removeEventListener('visibilitychange', visibility)
  }
}
export const saveManager = { load, save, startAutoSave, offline, resetProgress }
