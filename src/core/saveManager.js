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
import { autoForgeSettings } from '../items/forgeService.js'

const SAVE_KEY = 'emberbound.v1'
export const journey = {
  lesson: 0,
  trophies: [],
  auto: false,
  autoOpen: true,
  muted: true,
  failed: 0,
  pending: null,
  lastVisit: Date.now(),
  finished: false,
}
const systems = {
  equipmentManager,
  questManager,
  upgradeManager,
  tokenTreeManager,
  skillTreeManager,
  heroLevelManager,
  classManager,
  itemBox,
}
const numbers = [
  'wave',
  'maxWave',
  'scraps',
  'essence',
  'tokens',
  'forgeLevel',
  'luckyForgeCharges',
  'lockpicks',
  'pityCounter',
]

function save() {
  journey.lastVisit = Date.now()
  const game = Object.fromEntries(numbers.map((k) => [k, gameManager[k]]))
  game.failedBosses = [...gameManager.failedBosses]
  const state = Object.fromEntries(
    Object.entries(systems).map(([key, sys]) => [key, sys.getSerializableState()])
  )
  const filters = { ...autoForgeSettings, discardTiers: [...autoForgeSettings.discardTiers] }
  try {
    localStorage.setItem(
      SAVE_KEY,
      JSON.stringify({ game, state, filters, journey, seed: getPrngSeed(), farm: gameManager.farmMode })
    )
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
    if (!raw) return
    const data = JSON.parse(raw)
    for (const key of numbers)
      if (Number.isSafeInteger(data.game[key]) && data.game[key] >= 0) gameManager[key] = data.game[key]
    seedPrng(data.seed)
    for (const [key, sys] of Object.entries(systems)) if (data.state[key]) sys.loadState(data.state[key])
    Object.assign(journey, data.journey)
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
    'tokensChanged',
    'essenceChanged',
    'forgeLevelChanged',
    'lockpicksChanged',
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
    [itemBox, 'changed'],
  ])
    unsubscribe.push(sys.on(key, schedule))
  window.addEventListener('pagehide', save)
  const visibility = () => {
    if (document.hidden) save()
  }
  document.addEventListener('visibilitychange', visibility)
  const page = window,
    doc = document
  return () => {
    unsubscribe.forEach((off) => off())
    page.removeEventListener('pagehide', save)
    doc.removeEventListener('visibilitychange', visibility)
  }
}
export const saveManager = { load, save, startAutoSave, offline }
