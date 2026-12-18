import { gameManager } from '../core/gameManager.js'
import { tokenTreeManager } from '../core/tokenTreeManager.js'
import { hero } from './hero.js'
import { speedManager } from '../core/speedManager.js'
import { heroLevelManager } from '../core/heroLevelManager.js'
import { classManager } from '../core/classManager.js'
import { EventEmitter } from '../core/eventEmitter.js'
import { BALANCE, bossStats } from '../core/balance.js'
import { getTierForWave, TIER_ORDER } from '../items/itemData.js'
import { equipmentManager } from '../items/equipmentManager.js'

const ENEMY_NAMES = ['Goblin', 'Skeleton', 'Zombie', 'Bat', 'Dragon', 'Demon', 'Scorpion', 'Spider']
const BOSS_NAMES = ['Goblin King', 'Dark Knight', 'Stone Troll', 'Wyvern', 'Death Lord', 'Ancient Dragon']

export const AFFIXES = [
  { id: 'armored', label: 'Armored', color: '#aaaaff', desc: 'HP ×1.75' },
  { id: 'enraged', label: 'Enraged', color: '#ff6666', desc: 'Attack ×1.5' },
  { id: 'regenerating', label: 'Regenerating', color: '#66ff88', desc: 'Regens 1% max HP/s' },
  { id: 'swift', label: 'Swift', color: '#ffdd44', desc: 'Attacks every 1.6s' },
]

function affixChance(wave) {
  if (wave < 20) return 0
  if (wave < 40) return 0.1
  if (wave < 80) return 0.2
  return 0.3
}

class Enemy extends EventEmitter {
  constructor() {
    super()
    this.wave = 1
    this.hp = 0
    this.maxHp = 0
    this.attack = 0
    this.attackInterval = 2000
    this.isBoss = false
    this.isChest = false
    this.affix = null
    this._timer = null
    this._regenTimer = null
    this._burns = new Set()
    this._generation = 0

    hero.on('death', () => {
      if (!this.isBoss) return
      const wave = this.wave
      this._farm(wave)
      gameManager.emit('bossFailed', wave)
    })
    gameManager.on('equipChanged', () => {
      if (!this._timer || this._attackDelay === this.attackInterval) return
      // Equipping or removing a hammer shouldn't cancel a nearly landed blow.
      const fraction = Math.max(0, (this._due - Date.now()) / this.attackInterval)
      this._startAttackLoop(fraction)
    })
  }

  start() {
    hero.restore()
    this.spawnNext()
  }

  get name() {
    if (this.isChest) return 'Treasure Chest'
    if (this.isBoss) return this.bossName
    // The king's guards hold the first gate, including its repeatable farm.
    if (this.wave === 4) return 'Goblin'
    return ENEMY_NAMES[(this.wave - 1) % ENEMY_NAMES.length]
  }

  get bossName() {
    return BOSS_NAMES[(Math.ceil(gameManager.wave / 5) - 1) % BOSS_NAMES.length]
  }

  _baseStats(wave) {
    return {
      hp: Math.round(BALANCE.ENEMY_HP_BASE * BALANCE.ENEMY_HP_EXP ** (wave - 1)),
      atk: Math.round(BALANCE.ENEMY_ATK_BASE * BALANCE.ENEMY_ATK_EXP ** (wave - 1)),
    }
  }

  _spawn(wave, kind, stats, affix = null) {
    this._stop()
    this.wave = wave
    this.isBoss = kind === 'boss'
    this.isChest = kind === 'chest'
    this.affix = affix
    this.maxHp = Math.round(stats.hp * (affix?.id === 'armored' ? 1.75 : 1))
    this.attack = Math.round(stats.atk * (affix?.id === 'enraged' ? 1.5 : 1))
    this.hp = this.maxHp
    if (!this.isChest) this._startAttackLoop()
    this._startRegenTick()
    this.emit('hpChanged', this.hp, this.maxHp)
    gameManager.fireEnemySpawned()
  }

  spawnForWave(wave) {
    const affix = Math.random() < affixChance(wave) ? AFFIXES[Math.floor(Math.random() * AFFIXES.length)] : null
    this._spawn(wave, 'enemy', this._baseStats(wave), affix)
  }

  spawnChest(wave) {
    this._spawn(wave, 'chest', { hp: this._baseStats(wave).hp / 2, atk: 0 })
  }

  spawnBoss(wave) {
    this._spawn(wave, 'boss', bossStats(wave))
  }

  _farm(wave) {
    gameManager.enterFarmMode(wave)
    this.spawnForWave(wave - 1)
  }

  // A first encounter starts immediately. A failed gate waits for a rematch
  // even if the player visited a different region and returned on foot.
  spawnNext() {
    const wave = gameManager.wave
    const boss = gameManager.isBossWave(wave)
    if (boss && gameManager.failedBosses.has(wave) && gameManager.retryWave !== wave) {
      this._farm(wave)
      return
    }
    if (gameManager.farmMode.active) gameManager.exitFarmMode()
    if (boss) this.spawnBoss(wave)
    else this.spawnForWave(wave)
  }

  challengeBoss() {
    const { active, bossWave } = gameManager.farmMode
    if (!active || bossWave !== gameManager.wave || this.isChest || this.isBoss) return false
    gameManager.retryWave = bossWave
    this.start()
    return true
  }

  travelToWave(wave) {
    if (this.isBoss || this.isChest || !Number.isInteger(wave) || wave < 1 || wave > gameManager.maxWave)
      return false
    gameManager.setWave(wave)
    this.start()
    return true
  }

  ignite(amount) {
    const timer = setTimeout(() => {
      this._burns.delete(timer)
      this.takeDamage(amount, 'burn')
    }, Math.round(600 / speedManager.multiplier))
    this._burns.add(timer)
  }

  takeDamage(amount, kind = 'normal') {
    if (this.hp <= 0) return
    this.hp = Math.max(0, this.hp - amount)
    gameManager.emit('combatHit', { side: 'enemy', amount, kind })
    this.emit('hpChanged', this.hp, this.maxHp)
    if (this.hp <= 0) this._die()
  }

  _die() {
    this._stop()
    hero.restore()
    if (this.isChest) {
      // Stay at zero HP (no attacks or travel) until the lock is resolved.
      gameManager.fireChestKilled(this.wave)
      return
    }

    const base = 1 + Math.floor((this.wave - 1) / 5)
    const bonus = this.affix && !gameManager.farmMode.active ? Math.ceil(base * 0.5) : 0
    const reward = this.isBoss ? base * 3 : base + bonus
    const collected = gameManager.addScraps(reward)
    gameManager.fireEnemyKilled(collected)
    heroLevelManager.addXp(reward)

    if (this.isBoss) {
      gameManager.failedBosses.delete(this.wave)
      gameManager.retryWave = 0
      const rank = TIER_ORDER.indexOf(getTierForWave(this.wave))
      const amount = BALANCE.ESSENCE_PER_BOSS_BY_ZONE_RANK[rank]
      const essence = Math.round(amount * (1 + tokenTreeManager.getEssenceBonusPct() / 100))
      gameManager.addEssence(essence)
      gameManager.emit('bossDefeated', this.wave, essence)
    } else {
      const chestsUnlocked = gameManager.forgeLevel >= 10
      if (chestsUnlocked && Math.random() < 0.05) gameManager.addLockpicks(1)
      if (gameManager.farmMode.active) {
        this.spawnForWave(this.wave)
        return
      }
      if (chestsUnlocked && Math.random() < 0.15) {
        this.spawnChest(this.wave)
        return
      }
    }

    gameManager.nextWave()
    this.spawnNext()
  }

  get _attackDelay() {
    const base = this.affix?.id === 'swift' ? 1600 : 2000
    const slow = equipmentManager.hasUnique('hammer') ? 1.4 : 1
    return Math.max(10, Math.round((base * slow) / speedManager.multiplier))
  }

  _startAttackLoop(fraction = 1) {
    this._stopAttackLoop()
    if (this.isChest || this.hp <= 0) return
    this.attackInterval = this._attackDelay
    const delay = Math.round(fraction * this.attackInterval)
    this._due = Date.now() + delay
    const generation = this._generation
    this._timer = setTimeout(() => {
      this._timer = null
      const shield = classManager.getShieldReflectRatio()
      const taken = hero.takeDamage(this.attack)
      if (generation !== this._generation) return
      const thorns = taken > 0 && equipmentManager.hasUnique('thornmail') ? 0.6 : 0
      const reflect = Math.round(this.attack * (thorns + shield))
      if (reflect > 0) this.takeDamage(reflect, 'reflect')
      if (generation === this._generation) this._startAttackLoop()
    }, delay)
  }

  _stopAttackLoop() {
    clearTimeout(this._timer)
    this._timer = null
  }

  _startRegenTick() {
    clearInterval(this._regenTimer)
    if (this.affix?.id !== 'regenerating') return
    this._regenTimer = setInterval(() => {
      if (this.hp <= 0 || this.hp === this.maxHp) return
      this.hp = Math.min(this.maxHp, this.hp + Math.max(1, Math.round(this.maxHp * 0.01)))
      this.emit('hpChanged', this.hp, this.maxHp)
    }, Math.round(1000 / speedManager.multiplier))
  }

  _stop() {
    this._generation++
    this._stopAttackLoop()
    clearInterval(this._regenTimer)
    for (const timer of this._burns) clearTimeout(timer)
    this._burns.clear()
  }
}

export const enemy = new Enemy()
