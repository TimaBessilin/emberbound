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
  }

  recalculateMaxHp() {
    const max =
      BASE_MAX_HP +
      upgradeManager.getEffect('heroHp') +
      tokenTreeManager.getHpBonus() +
      heroLevelManager.getHpBonus() +
      classManager.getHpBonus() +
      equipmentManager.setHpBonus
    this.maxHp = Math.max(1, Math.round(max * (equipmentManager.hasUnique('crown') ? 0.8 : 1)))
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

  get regen() {
    const base = equipmentManager.hpRegenBonus
    const bonus = upgradeManager.getEffect('regenRate') + tokenTreeManager.getRegenRateBonus()
    return base > 0 ? Math.max(1, Math.round(base * (1 + bonus / 100))) : 0
  }

  takeDamage(raw) {
    if (classManager.checkShieldBlock() || classManager.checkTenacity()) return 0
    const remaining = classManager.consumeBarrier(raw)
    if (remaining === 0) return 0
    const dmg = Math.max(1, Math.round(remaining / armorMitigationMultiplier(this.defense)))
    this.hp = Math.max(0, this.hp - dmg)
    gameManager.emit('combatHit', { side: 'hero', amount: dmg, kind: 'normal' })
    this.emit('hpChanged', this.hp, this.maxHp)
    if (this.hp <= 0) this.die()
    return dmg
  }

  heal(amount) {
    this.hp = Math.min(this.maxHp, this.hp + amount)
    this.emit('hpChanged', this.hp, this.maxHp)
  }

  restore() {
    this.hp = this.maxHp
    this.emit('hpChanged', this.hp, this.maxHp)
  }

  die() {
    classManager.clearSkeletons()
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
