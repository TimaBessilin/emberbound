import { rekindle } from '../core/reforgeJourney.js'
import { equipmentManager } from '../items/equipmentManager.js'
import { upgradeManager } from '../core/upgradeManager.js'
import { tokenTreeManager } from '../core/tokenTreeManager.js'
import { speedManager } from '../core/speedManager.js'
import { heroLevelManager } from '../core/heroLevelManager.js'
import { classManager } from '../core/classManager.js'
import { gameManager } from '../core/gameManager.js'
import { EventEmitter } from '../core/eventEmitter.js'
import { armorMitigationMultiplier } from './formulas.js'

const BASE_MAX_HP = 60

class Hero extends EventEmitter {
  constructor() {
    super()
    this.hp = BASE_MAX_HP
    this.maxHp = BASE_MAX_HP
    this._regenTimer = null
    this.siphonTarget = null
    this._healCarry = 0
  }

  recalculateMaxHp() {
    const max =
      BASE_MAX_HP +
      upgradeManager.getEffect('heroHp') +
      tokenTreeManager.getHpBonus() +
      heroLevelManager.getHpBonus() +
      classManager.getHpBonus() +
      equipmentManager.setHpBonus
    this.maxHp = Math.max(1, Math.round(max * rekindle.hpMultiplier * (equipmentManager.hasUnique('crown') ? 0.8 : 1)))
    this.hp = Math.min(this.hp, this.maxHp)
    this.emit('hpChanged', this.hp, this.maxHp)
  }

  get defense() {
    return equipmentManager.defenseBonus + classManager.getDefenseBonus() + tokenTreeManager.getDefenseBonus()
  }

  get critChance() {
    // Independent rolls: class, then Hollow Crown, then token passives.
    const normal = (1 - classManager.getCritChance()) * (1 - tokenTreeManager.getCritBonus() / 100)
    return 1 - normal * (equipmentManager.hasUnique('crown') ? 0.7 : 1)
  }

  get lifesteal() {
    return tokenTreeManager.getLifestealRatio() + equipmentManager.lifestealBonus + classManager.getDKLifestealBonus()
  }

  get regen() {
    const base = equipmentManager.hpRegenBonus
    const bonus = upgradeManager.getEffect('regenRate') + tokenTreeManager.getRegenRateBonus()
    return base > 0 ? Math.max(1, Math.round(base * (1 + bonus / 100))) : 0
  }

  takeDamage(raw) {
    if (classManager.checkShieldBlock() || classManager.checkTenacity()) return 0
    const remaining = classManager.consumeShadowBarrier(raw)
    if (remaining === 0) return 0
    const mitigated = Math.max(1, Math.round(remaining / armorMitigationMultiplier(this.defense)))
    const dmg = classManager.receiveHit(mitigated, this.hp, this.maxHp)
    if (dmg === 0) return 0
    this.hp = Math.max(0, this.hp - dmg)
    gameManager.emit('combatHit', { side: 'hero', amount: dmg, kind: 'normal' })
    this.emit('hpChanged', this.hp, this.maxHp)
    if (this.hp <= 0) this.die()
    return dmg
  }

  sacrifice(ratio) {
    const cost = Math.min(this.hp - 1, Math.ceil(this.hp * ratio))
    if (cost <= 0) return
    this.hp -= cost
    this.emit('hpChanged', this.hp, this.maxHp)
  }

  get healingMultiplier() {
    return rekindle.route === 'hollow' ? 0.5 : 1
  }

  // Preserve a half point across odd rolls so repeated +1 regen still
  // heals on every second tick. Never bank overhealing or carry it to a new fight.
  projectedHeal(amount) {
    if (this.siphonTarget) {
      const possible = Math.min(this.maxHp - this.hp, amount)
      const stolen = Math.floor(possible * this.siphonTarget.mechanics.siphon + this._healCarry)
      return possible - Math.min(stolen, this.siphonTarget.recoveryLimit)
    }
    return this.healingMultiplier === 1 ? amount : Math.floor(amount * 0.5 + this._healCarry)
  }

  heal(amount) {
    const gain = this.projectedHeal(amount)
    if (this.siphonTarget) {
      // Only real healing is diverted. A full HP hero never feeds the Lord.
      const possible = Math.min(this.maxHp - this.hp, amount)
      const stolen = possible - gain
      this._healCarry = (this._healCarry + possible * this.siphonTarget.mechanics.siphon) % 1
      this.siphonTarget.recover(stolen)
    } else {
      this._healCarry = rekindle.route === 'hollow' ? this._healCarry + amount * 0.5 - gain : 0
    }
    this.hp = Math.min(this.maxHp, this.hp + gain)
    if (this.hp === this.maxHp) this._healCarry = 0
    this.emit('hpChanged', this.hp, this.maxHp)
  }

  restore() {
    this._healCarry = 0
    this.hp = this.maxHp
    this.emit('hpChanged', this.hp, this.maxHp)
  }

  die() {
    classManager.onDeath()
    this.emit('death')
    this.restore()
  }

  startRegenTick() {
    if (this._regenTimer) clearInterval(this._regenTimer)
    const interval = Math.max(50, Math.round(1000 / speedManager.multiplier))
    this._regenTimer = setInterval(() => {
      if (this.hp < this.maxHp && this.regen) this.heal(this.regen)
    }, interval)
  }
}

export const hero = new Hero()
