import { rekindle } from '../core/reforgeJourney.js'
import { BALANCE } from '../core/balance.js'
import { equipmentManager } from '../items/equipmentManager.js'
import { upgradeManager } from '../core/upgradeManager.js'
import { tokenTreeManager } from '../core/tokenTreeManager.js'
import { speedManager } from '../core/speedManager.js'
import { heroLevelManager } from '../core/heroLevelManager.js'
import { classManager } from '../core/classManager.js'
import { hero } from './hero.js'
import { legacyForge } from './legacy.js'
import { EventEmitter } from '../core/eventEmitter.js'

const BASE_DAMAGE = 5
const BASE_INTERVAL_MS = 1500

class HeroAutoAttack extends EventEmitter {
  constructor() {
    super()
    this._timer = null
    this._enemy = null
    this._gen = 0
    this._daggerChain = 0
    this._maulChain = 0
  }

  setEnemy(enemy) {
    this._enemy = enemy
  }

  get intervalMs() {
    const base = equipmentManager.hitDelay(
      BASE_INTERVAL_MS -
        upgradeManager.getEffect('attackSpeed') -
        tokenTreeManager.getAttackSpeedBonus() -
        heroLevelManager.getAttackSpeedBonus() -
        equipmentManager.attackSpeedBonus -
        classManager.getAttackSpeedBonus()
    )
    return Math.round(base / classManager.getBattleFrenzyMultiplier())
  }

  get _interval() {
    return Math.max(10, Math.round(this.intervalMs / speedManager.multiplier))
  }

  get _rawDamage() {
    const base =
      BASE_DAMAGE +
      equipmentManager.attackBonus +
      tokenTreeManager.getAttackBonus() +
      heroLevelManager.getAttackBonus() +
      upgradeManager.getEffect('flatDamage')
    return base * tokenTreeManager.getDamageMultiplier() * classManager.getDamageMultiplier() * rekindle.damageMultiplier
  }

  get damage() {
    return Math.round(this._rawDamage)
  }

  start() {
    const gen = ++this._gen
    clearTimeout(this._timer)
    const schedule = () => {
      const interval = this._interval
      this._due = performance.now() + interval
      this._timer = setTimeout(tick, interval)
    }
    const tick = () => {
      if (gen !== this._gen) return
      this._tick()
      // A synchronous class or level change can already have restarted the loop.
      if (gen === this._gen) schedule()
    }
    schedule()
  }

  _tick() {
    const target = this._enemy
    if (!target || target.hp <= 0) return
    const weapon = equipmentManager.getSlot('leftHand')?.unique
    this._daggerChain = weapon === 'daggers' ? (this._daggerChain + 1) % 3 : 0
    this._maulChain = weapon === 'maul' ? (this._maulChain + 1) % 2 : 0
    const double =
      (weapon === 'daggers' && this._daggerChain === 0) || (weapon === 'maul' && this._maulChain === 0)
    const opening = weapon === 'spear' && target.hp > target.maxHp / 2
    let critMult = classManager.rollCrit()
    if (critMult === 1 && equipmentManager.hasUnique('crown') && Math.random() < 0.3) critMult = 2
    if (critMult === 1) {
      const chance = tokenTreeManager.getCritBonus() / 100
      if (chance > 0 && Math.random() < chance) critMult = 1.5
    }

    const attack = this._rawDamage
    const base = attack * critMult * (opening ? 1.6 : 1)
    const role = classManager.selectedClass
    const strike = classManager.classStrike(base)
    const dmg = Math.round(strike) * (double ? 2 : 1)
    const crit = critMult > 1 || double || strike > base
    const kind = crit ? 'crit' : weapon === 'hammer' ? 'frost' : 'normal'
    const before = target.hp
    const encounter = target.encounterId
    const limit = target.isBoss ? Math.ceil(hero.maxHp * BALANCE.BOSS_LEECH_LIMIT) : Infinity
    const ratio = hero.lifesteal
    const grip = classManager.getDKLifestealBonus()
    const dealt = target.takeDamage(dmg, kind, weapon) ?? Math.min(dmg, before)
    // A killing blow may have spawned another enemy synchronously.
    if (weapon === 'emberblade' && encounter === target.encounterId && target.hp > 0) {
      // Wind shear resists the steel, but a burn still uses the full strike.
      const burnBase = target.mechanics?.windShear ? dmg : dealt
      target.ignite(Math.max(1, Math.round(burnBase / 4)))
    }
    // classStrike adds damage only to rage counters and post-dodge ripostes.
    if (strike > base) legacyForge.trigger(role, target, encounter, attack, hero)
    const stolen = Math.min(limit, Math.floor(dealt * ratio))
    if (stolen > 0 && hero.hp < hero.maxHp) {
      const before = hero.hp
      const baseHeal = grip > 0 ? hero.projectedHeal(Math.floor(dealt * (ratio - grip) + 1e-9)) : 0
      hero.heal(stolen)
      const extra = hero.hp - before - baseHeal
      if (grip > 0 && extra > 0) this.emit('deathGrip', extra)
    }
    this.emit('attack', dmg, crit)
  }
}

export const heroAutoAttack = new HeroAutoAttack()
