import { equipmentManager } from '../items/equipmentManager.js'
import { prng } from './prng.js'
import { rollTierForForgeLevel, TIER_ORDER } from '../items/itemData.js'
import { EventEmitter } from './eventEmitter.js'
import { rekindle } from './reforgeJourney.js'
import { BALANCE, LAST_WAVE } from './balance.js'

const BASE_MAX_SCRAPS = 10

class GameManager extends EventEmitter {
  constructor() {
    super()
    this.scraps = 0
    this.wave = 1
    this.maxWave = 1
    this.roadCleared = false
    this.essence = 0
    this.forgeLevel = 1
    this.pityCounter = 0
    this.tokens = 0
    this.luckyForgeCharges = 0
    this.farmMode = { active: false, bossWave: 0 }
    // A trip back to an earlier area must not silently retry a lost encounter.
    this.failedBosses = new Set()
    this.retryWave = 0
  }

  get maxScraps() {
    return BASE_MAX_SCRAPS + (equipmentManager.maxScrapsBonus ?? 0)
  }

  get forgeUpgradeCost() {
    return Math.round(
      BALANCE.FORGE_LEVEL_COST_BASE * Math.pow(BALANCE.FORGE_LEVEL_COST_EXP, this.forgeLevel)
    )
  }

  purchaseForgeUpgrade() {
    const cost = this.forgeUpgradeCost
    if (this.essence < cost) return false
    this.spendEssence(cost)
    this.forgeLevel++
    this.emit('forgeLevelChanged', this.forgeLevel)
    return true
  }

  rollForgeTier(extraChance = 0) {
    const level = this.forgeLevel + rekindle.forgeBonus
    let tier = rollTierForForgeLevel(level)
    // Mastery uses the same unlocked tiers. Count only the winning result
    // towards the bad-luck guarantee, once per paid item.
    if (extraChance > 0 && prng() * 100 < extraChance) {
      const extra = rollTierForForgeLevel(level)
      if (TIER_ORDER.indexOf(extra) > TIER_ORDER.indexOf(tier)) tier = extra
    }
    if (tier === 'D') {
      this.pityCounter++
      if (this.pityCounter >= BALANCE.FORGE_PITY_LIMIT) {
        this.pityCounter = 0
        tier = rollTierForForgeLevel(level, { excludeD: true })
      }
    } else {
      this.pityCounter = 0
    }
    return tier
  }

  addScraps(n) {
    const previous = this.scraps
    this.scraps += Math.max(0, Math.min(this.maxScraps - previous, Math.floor(n)))
    if (this.scraps === previous) return 0
    const gain = this.scraps - previous
    this.emit('scrapsChanged', this.scraps)
    return gain
  }

  spendScrap(amount = 1) {
    // A smaller bag stops new income. It must not confiscate saved scrap.
    if (!Number.isSafeInteger(amount) || amount < 1 || amount > this.scraps) return false
    this.scraps -= amount
    this.emit('scrapsChanged', this.scraps)
    return true
  }

  isBossWave(wave) {
    return wave % 5 === 0
  }

  enterFarmMode(bossWave) {
    this.retryWave = 0
    this.failedBosses.add(bossWave)
    this.farmMode = { active: true, bossWave }
    this.emit('farmModeChanged', this.farmMode)
  }

  exitFarmMode() {
    this.farmMode = { active: false, bossWave: 0 }
    this.emit('farmModeChanged', this.farmMode)
  }

  setWave(wave) {
    this.retryWave = 0
    this.wave = wave
    this.emit('waveChanged', this.wave)
  }

  get atSummit() {
    return this.roadCleared && this.wave === LAST_WAVE
  }

  nextWave() {
    if (this.wave === LAST_WAVE) this.roadCleared = true
    else this.wave++
    if (this.wave > this.maxWave) this.maxWave = this.wave
    this.emit('waveChanged', this.wave)
  }

  fireEnemyKilled(scrapsEarned) {
    this.emit('enemyKilled', this.wave, scrapsEarned)
  }

  fireEnemySpawned() {
    this.emit('enemySpawned')
  }

  fireItemForged() {
    this.emit('itemForged')
  }

  fireEquipChanged() {
    this.emit('equipChanged')
  }

  addTokens(n) {
    this.tokens += n
    this.emit('tokensChanged', this.tokens)
  }

  spendTokens(n) {
    this.tokens = Math.max(0, this.tokens - n)
    this.emit('tokensChanged', this.tokens)
  }

  consumeLuckyForge() {
    if (this.luckyForgeCharges <= 0) return false
    this.luckyForgeCharges--
    this.emit('tokensChanged', this.tokens)
    return true
  }

  addEssence(n) {
    this.essence += n
    this.emit('essenceChanged', this.essence)
  }

  spendEssence(n) {
    this.essence = Math.max(0, this.essence - n)
    this.emit('essenceChanged', this.essence)
  }

  setScraps(n) {
    this.scraps = Math.min(this.maxScraps, Math.max(0, n))
    this.emit('scrapsChanged', this.scraps)
  }
}

export const gameManager = new GameManager()
