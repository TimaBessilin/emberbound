import { rekindle } from '../core/reforgeJourney.js'
import { blueprints } from '../core/blueprints.js'
import { gameManager } from '../core/gameManager.js'
import { tokenTreeManager } from '../core/tokenTreeManager.js'
import { hero } from './hero.js'
import { speedManager } from '../core/speedManager.js'
import { heroLevelManager } from '../core/heroLevelManager.js'
import { classManager } from '../core/classManager.js'
import { EventEmitter } from '../core/eventEmitter.js'
import { BALANCE, bossStats, enemyStats } from '../core/balance.js'
import { getTierForWave, TIER_ORDER } from '../items/itemData.js'
import { equipmentManager } from '../items/equipmentManager.js'
import { bossNameForWave, createBossMechanics } from './bossMechanics.js'
import { bestiary, foeAt } from '../core/bestiary.js'

export { BOSS_NAMES } from './bossMechanics.js'
export { ENEMY_NAMES } from '../core/bestiary.js'

export const AFFIXES = [
  { id: 'armored', label: 'Armored', color: '#aaaaff', desc: 'HP ×1.75' },
  { id: 'enraged', label: 'Enraged', color: '#ff6666', desc: 'Attack ×1.5' },
  { id: 'regenerating', label: 'Regenerating', color: '#66ff88', desc: 'Heals 1% HP/s, up to 20% per fight' },
  { id: 'swift', label: 'Swift', color: '#ffdd44', desc: 'Attacks every 1.6s' },
]

export function roadAttack(attack, route = rekindle.route) {
  return route === 'iron' ? Math.round(attack * 1.4) : attack
}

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
    this.affix = null
    this._timer = null
    this._regenTimer = null
    this._burns = new Set()
    this._generation = 0

    hero.on('death', () => {
      if (!this.isBoss) return
      const wave = this.wave
      const move = this._contact
      this._farm(wave)
      gameManager.emit('bossFailed', wave, move)
    })
    gameManager.on('equipChanged', () => {
      if (!this._timer || this._attackDelay === this.attackInterval) return
      // Equipping or removing a hammer shouldn't cancel a nearly landed blow.
      const fraction = Math.max(0, (this._due - performance.now()) / this.attackInterval)
      this._startAttackLoop(fraction)
    })
  }

  start() {
    hero.restore()
    this.spawnNext()
  }

  // The same monster can spawn twice on a farm wave. A new encounter
  // invalidates its previous swing even if the name and wave are unchanged.
  get encounterId() {
    return this._generation
  }

  get name() {
    if (this.isBoss) return this.bossName
    return foeAt(this.wave)
  }

  get bossName() {
    return bossNameForWave(this.isBoss ? this.wave : gameManager.wave)
  }

  _baseStats(wave) {
    return enemyStats(wave)
  }

  // Abandoning a route must not reroll an affix, restore HP or buy time
  // against a pending swing. A farm opponent is one wave behind the gate.
  refreshAttack(base = this.isBoss ? this.gateStats(this.wave).atk : this._baseStats(this.wave).atk) {
    this.attack = this.isBoss ? base : roadAttack(Math.round(base * (this.affix?.id === 'enraged' ? 1.5 : 1)))
  }

  _spawn(wave, kind, stats, affix = null) {
    this._stop()
    this.wave = wave
    this.isBoss = kind === 'boss'
    this.hunted = this.isBoss && rekindle.hunting(wave)
    this.mechanics = this.isBoss ? createBossMechanics(wave, this.hunted, rekindle.route === 'blood') : null
    this.affix = affix
    bestiary.observe(wave, false, affix?.id)
    this.maxHp = Math.round(stats.hp * (affix?.id === 'armored' ? 1.75 : 1))
    // Both healing effects have finite reserves. Even a low damage build
    // can outlast the encounter. A new spawn clears the previous sink.
    this._healingReserve = this.mechanics?.regeneration || this.mechanics?.siphon
      ? Math.floor(this.maxHp * 0.2) : 0
    if (this.mechanics?.siphon) hero.siphonTarget = this
    this.refreshAttack(stats.atk)
    this.hp = this.maxHp
    this._startAttackLoop()
    this._startRegenTick()
    this.emit('hpChanged', this.hp, this.maxHp)
    gameManager.fireEnemySpawned()
  }

  spawnForWave(wave) {
    const affix = Math.random() < affixChance(wave) ? AFFIXES[Math.floor(Math.random() * AFFIXES.length)] : null
    this._spawn(wave, 'enemy', this._baseStats(wave), affix)
  }

  gateStats(wave) {
    const stats = bossStats(wave)
    stats.atk = roadAttack(stats.atk)
    if (rekindle.hunting(wave)) stats.hp = Math.max(stats.hp * 2, bossStats(Math.min(450, rekindle.bestWave)).hp)
    return stats
  }

  get recoveryLimit() {
    return Math.min(this._healingReserve, this.maxHp - this.hp)
  }

  recover(amount) {
    const restored = Math.min(this.recoveryLimit, amount)
    if (restored <= 0 || this.hp <= 0) return
    this._healingReserve -= restored
    if (!this._healingReserve) this.mechanics.exhaustRecovery()
    this.hp += restored
    this.emit('recovered', restored)
    this.emit('hpChanged', this.hp, this.maxHp)
  }

  spawnBoss(wave) {
    this._spawn(wave, 'boss', this.gateStats(wave))
  }

  _farm(wave) {
    gameManager.enterFarmMode(wave)
    this.spawnForWave(wave - 1)
  }

  // A first encounter starts immediately. A failed gate waits for a rematch
  // even if the player visited a different region and returned on foot.
  spawnNext() {
    const wave = gameManager.wave
    // After victory, hold the last camp. Return trips cannot pay the dragon twice.
    if (gameManager.atSummit) {
      if (gameManager.farmMode.active) gameManager.exitFarmMode()
      this.spawnForWave(wave - 1)
      return
    }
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
    if (!active || bossWave !== gameManager.wave || this.isBoss) return false
    gameManager.retryWave = bossWave
    this.start()
    return true
  }

  travelToWave(wave) {
    if (this.isBoss || !Number.isInteger(wave) || wave < 1 || wave > gameManager.maxWave)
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

  takeDamage(amount, kind = 'normal', weapon) {
    if (this.hp <= 0 || amount <= 0) return 0
    if (this.mechanics) amount = this.mechanics.receive(amount, kind, this.hp, this.maxHp, weapon)
    const dealt = Math.min(this.hp, amount)
    this.hp -= dealt
    gameManager.emit('combatHit', { side: 'enemy', amount, kind })
    this.emit('hpChanged', this.hp, this.maxHp)
    if (this.hp <= 0) this._die()
    return dealt
  }

  _die() {
    bestiary.observe(this.wave, true)
    this._stop()
    hero.restore()
    const base = 1 + Math.floor((this.wave - 1) / 5)
    const bonus = this.affix && !gameManager.farmMode.active ? Math.ceil(base * 0.5) : 0
    const reward = this.isBoss ? base * 3 : base + bonus
    const collected = gameManager.addScraps(reward)
    gameManager.fireEnemyKilled(collected)
    heroLevelManager.addXp(reward)

    if (this.isBoss) {
      if (this.hunted) {
        const won = !this.mechanics.missed && rekindle.recordHunt(this.wave)
        gameManager.emit('huntResult', won, rekindle.hunt.done)
      }
      gameManager.failedBosses.delete(this.wave)
      gameManager.retryWave = 0
      const rank = TIER_ORDER.indexOf(getTierForWave(this.wave))
      const amount = BALANCE.ESSENCE_PER_BOSS_BY_ZONE_RANK[rank]
      const essence = rekindle.bossEssence(Math.round(amount * (1 + tokenTreeManager.getEssenceBonusPct() / 100)))
      gameManager.addEssence(essence)
      rekindle.completeRoute(this.wave)
      gameManager.emit('bossDefeated', this.wave, essence, blueprints.reward(this.wave))
    } else if (gameManager.farmMode.active || gameManager.atSummit) {
      this.spawnForWave(this.wave)
      return
    }

    gameManager.nextWave()
    this.spawnNext()
  }

  // The imprint chills one swing, preserving the time already spent winding up.
  delaySwing() {
    if (!this._timer) return
    const remaining = Math.max(0, this._due - performance.now()) / this.attackInterval
    const slow = BALANCE.HAMMER_SLOW * (this.isBoss ? 1 - BALANCE.BOSS_SLOW_RESIST : 1)
    this._startAttackLoop(remaining + slow)
  }

  get _attackDelay() {
    const base = this.affix?.id === 'swift' ? 1600 : 2000
    const slow = equipmentManager.hasUnique('hammer') ? BALANCE.HAMMER_SLOW : 0
    const resist = this.isBoss ? BALANCE.BOSS_SLOW_RESIST : 0
    return Math.max(10, Math.round((base * (1 + slow * (1 - resist))) / speedManager.multiplier))
  }

  _startAttackLoop(fraction = 1) {
    this._stopAttackLoop()
    if (this.hp <= 0) return
    this.attackInterval = this._attackDelay
    const delay = Math.round(fraction * this.attackInterval)
    this._due = performance.now() + delay
    const generation = this._generation
    this._timer = setTimeout(() => {
      this._timer = null
      // Contact precedes damage resolution. A dodge, a shield or a lethal
      // riposte can leave no damage event or replace the target immediately.
      const move = this.mechanics?.preview
      const regen = this.mechanics?.regeneration
      const raw = this.mechanics?.strike(this.attack) ?? this.attack
      if (regen) this.recover(Math.round(this.maxHp * regen))
      this.emit('attack', this.attackInterval, move)
      const shield = classManager.getShieldReflectRatio()
      this._contact = move
      const taken = hero.takeDamage(raw)
      this._contact = null
      if (generation !== this._generation) return
      const thorns = taken > 0 && equipmentManager.hasUnique('thornmail') ? 0.6 : 0
      const reflect = Math.round(raw * (thorns + shield))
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
    // A finite reserve lets even slow builds wear down a farming target.
    let reserve = Math.floor(this.maxHp * 0.2)
    const tick = Math.max(1, Math.round(this.maxHp * 0.01))
    this._regenTimer = setInterval(() => {
      if (this.hp <= 0 || this.hp === this.maxHp) return
      const healed = Math.min(tick, reserve, this.maxHp - this.hp)
      reserve -= healed
      this.hp += healed
      if (!reserve) clearInterval(this._regenTimer)
      this.emit('hpChanged', this.hp, this.maxHp)
    }, Math.round(1000 / speedManager.multiplier))
  }

  _stop() {
    hero.siphonTarget = null
    this._generation++
    this._stopAttackLoop()
    clearInterval(this._regenTimer)
    for (const timer of this._burns) clearTimeout(timer)
    this._burns.clear()
  }
}

export const enemy = new Enemy()
