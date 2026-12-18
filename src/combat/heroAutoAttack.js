import { equipmentManager } from '../items/equipmentManager.js'
import { upgradeManager } from '../core/upgradeManager.js'
import { tokenTreeManager } from '../core/tokenTreeManager.js'
import { speedManager } from '../core/speedManager.js'
import { heroLevelManager } from '../core/heroLevelManager.js'
import { classManager } from '../core/classManager.js'
import { hero } from './hero.js'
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
  }

  setEnemy(enemy) {
    this._enemy = enemy
  }

  get intervalMs() {
    const base = Math.max(
      300,
      BASE_INTERVAL_MS -
        upgradeManager.getEffect('attackSpeed') -
        tokenTreeManager.getAttackSpeedBonus() -
        heroLevelManager.getAttackSpeedBonus() -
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
    return base * tokenTreeManager.getDamageMultiplier() * classManager.getDamageMultiplier()
  }

  get damage() {
    return Math.round(this._rawDamage)
  }

  start() {
    const gen = ++this._gen
    clearTimeout(this._timer)
    const schedule = () => {
      const interval = this._interval
      this._due = Date.now() + interval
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
    const double = weapon === 'daggers' && this._daggerChain === 0
    let critMult = classManager.rollCrit()
    if (critMult === 1 && equipmentManager.hasUnique('crown') && Math.random() < 0.3) critMult = 2
    if (critMult === 1) {
      const chance = tokenTreeManager.getCritBonus() / 100
      if (chance > 0 && Math.random() < chance) critMult = 1.5
    }

    const dmg = Math.round(this._rawDamage * critMult) * (double ? 2 : 1)
    const crit = critMult > 1 || double
    const kind = crit ? 'crit' : weapon === 'hammer' ? 'frost' : 'normal'
    if (weapon === 'emberblade' && target.hp > dmg) target.ignite(Math.max(1, Math.round(dmg / 4)))
    target.takeDamage(dmg, kind)

    const lifesteal = tokenTreeManager.getLifestealRatio() + classManager.getDKLifestealBonus()
    if (lifesteal > 0 && dmg > 0) hero.heal(Math.floor(dmg * lifesteal))
    this.emit('attack', dmg, crit)
  }
}

export const heroAutoAttack = new HeroAutoAttack()
