import { LAST_WAVE } from '../core/balance.js'
import { gameManager } from '../core/gameManager.js'
import { heroLevelManager } from '../core/heroLevelManager.js'
import { rekindle } from '../core/reforgeJourney.js'
import { QUEST_CHAINS } from './questDefinitions.js'
import { EventEmitter } from '../core/eventEmitter.js'

// all chains always visible; stepIndex tracks progress per chain
class QuestManager extends EventEmitter {
  constructor() {
    super()
    this._stepIndex = QUEST_CHAINS.map(() => 0)
    this._kills = 0
    this._forges = 0
    this._bonus = {}
    this._tenths = 0
  }

  init() {
    this._snapshot()
    gameManager.on('journeyStarted', () => this._snapshot())
    gameManager.on('enemyKilled', () => {
      this._kills++
      this._checkProgress()
    })
    gameManager.on('itemForged', () => {
      this._forges++
      this._checkProgress()
    })
    gameManager.on('waveChanged', () => {
      this._checkProgress()
    })
    gameManager.on('forgeLevelChanged', () => {
      this._checkProgress()
    })
  }

  // Group completed repeatable milestones into one visible payout. A returning
  // player may have thousands of kills, with some steps already paid in 0.1.
  _resolveStep(chain, stepIdx) {
    if (stepIdx < chain.steps.length) return { ...chain.steps[stepIdx], count: 1 }
    const { seed, interval, tokens, nameTemplate } = chain.infiniteScaling
    const { type } = chain.steps[0].condition
    const progress = type === 'wave' ? Math.min(LAST_WAVE, rekindle.bestWave) : this._getProgress({ type })
    const paid = stepIdx - chain.steps.length
    const count = Math.max(1, Math.floor((progress - seed) / interval) - paid)
    const target = seed + (paid + count) * interval
    if (type === 'wave' && target > LAST_WAVE) return null
    return {
      name: nameTemplate(target),
      condition: { type, target },
      reward: { type: 'tokens', value: tokens * count },
      count,
    }
  }

  // Track the moment each goal is reached. Banking claims before Hollow
  // cannot multiply old rewards, and leaving it won't erase earned tokens.
  _completed(chain) {
    const condition = chain.steps[0].condition
    const progress = condition.type === 'wave' ? Math.min(LAST_WAVE, rekindle.bestWave) : this._getProgress(condition)
    const { seed, interval } = chain.infiniteScaling
    const fixed = chain.steps.filter(step => step.condition.target <= progress).length
    return fixed + Math.max(0, Math.floor((progress - seed) / interval))
  }

  _snapshot() {
    this._earned = QUEST_CHAINS.map(chain => this._completed(chain))
  }

  _key(i, step) {
    // Repeating steps always pay as one batch. Storage stays bounded.
    return i + '/' + Math.min(step, QUEST_CHAINS[i].steps.length)
  }

  _trackHollow() {
    QUEST_CHAINS.forEach((chain, i) => {
      const reached = this._completed(chain)
      let index = Math.max(this._earned[i], this._stepIndex[i])
      while (index < reached) {
        const repeat = index >= chain.steps.length
        const reward = repeat
          ? { type: 'tokens', value: (reached - index) * chain.infiniteScaling.tokens }
          : chain.steps[index].reward
        if (reward.type === 'tokens') {
          const key = this._key(i, index)
          this._tenths += reward.value * 3
          this._bonus[key] = (this._bonus[key] ?? 0) + Math.floor(this._tenths / 10)
          this._tenths %= 10
        }
        index = repeat ? reached : index + 1
      }
      this._earned[i] = Math.max(this._earned[i], reached)
    })
  }

  getActiveQuests() {
    return QUEST_CHAINS.map((chain, chainIdx) => {
      const stepIdx = this._stepIndex[chainIdx]
      const step = this._resolveStep(chain, stepIdx)
      if (!step) return null
      const progress = this._getProgress(step.condition)
      const claimable = progress >= step.condition.target
      const extra = this._bonus[this._key(chainIdx, stepIdx)] ?? 0
      const nextStep = this._resolveStep(chain, stepIdx + step.count)
      return {
        chainId: chain.id,
        chainIdx,
        icon: chain.icon,
        name: step.name,
        reward: extra ? { ...step.reward, value: step.reward.value + extra } : step.reward,
        condition: step.condition,
        progress,
        claimable,
        nextName: nextStep?.name,
      }
    }).filter(Boolean)
  }

  claim(chainIdx) {
    const chain = QUEST_CHAINS[chainIdx]
    const stepIdx = this._stepIndex[chainIdx]
    const step = this._resolveStep(chain, stepIdx)
    if (!step || this._getProgress(step.condition) < step.condition.target) return

    this._stepIndex[chainIdx] += step.count
    if (step.reward.type === 'tokens') {
      const key = this._key(chainIdx, stepIdx)
      const bonus = this._bonus[key] ?? 0
      delete this._bonus[key]
      gameManager.addTokens(step.reward.value + bonus)
    } else if (step.reward.type === 'essence') {
      gameManager.essence += step.reward.value
      gameManager.emit('essenceChanged', gameManager.essence)
    } else if (step.reward.type === 'statPoint') {
      heroLevelManager.statPoints += step.reward.value
      gameManager.emit('heroLevelChanged')
    }

    this.emit('questUpdated', this.getActiveQuests())
  }

  getChainStep(chainId) {
    const idx = QUEST_CHAINS.findIndex((c) => c.id === chainId)
    return idx >= 0 ? this._stepIndex[idx] : 0
  }

  getSerializableState() {
    return {
      stepIndex: [...this._stepIndex],
      kills: this._kills,
      forges: this._forges,
      bonus: { ...this._bonus },
      tenths: this._tenths,
    }
  }

  loadState(data) {
    this._bonus = Object.fromEntries(Object.entries(data.bonus ?? {})
      .filter(([key, n]) => /^\d+\/\d+$/.test(key) && Number.isSafeInteger(n) && n > 0))
    this._tenths = Number.isInteger(data.tenths) && data.tenths > 0 ? data.tenths % 10 : 0
    if (Array.isArray(data.stepIndex)) {
      // pad if save predates a chain addition
      this._stepIndex = QUEST_CHAINS.map((_, i) => data.stepIndex[i] ?? 0)
    }
    if (typeof data.kills === 'number') this._kills = data.kills
    if (typeof data.forges === 'number') this._forges = data.forges
  }

  _getProgress(condition) {
    if (condition.type === 'wave') return rekindle.bestWave
    if (condition.type === 'kills') return this._kills
    if (condition.type === 'forges') return this._forges
    if (condition.type === 'ascensions') return gameManager.forgeLevel
    return 0
  }

  _checkProgress() {
    if (rekindle.route === 'hollow') this._trackHollow()
    this.emit('questUpdated', this.getActiveQuests())
  }
}

export const questManager = new QuestManager()
