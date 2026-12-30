import { equipmentManager } from '../items/equipmentManager.js'
import { tokenTreeManager } from './tokenTreeManager.js'
import { skillTreeManager, SKILL_TREE } from './skillTreeManager.js'
import { heroLevelManager } from './heroLevelManager.js'
import { rekindle } from './reforgeJourney.js'
import { upgradeManager } from './upgradeManager.js'
import { EventEmitter } from './eventEmitter.js'
import { speedManager } from './speedManager.js'
import { legacyForge } from '../combat/legacy.js'

const BASE_DAMAGE = 5
const SKELETON_ATTACK_INTERVAL = 2000
const PACT_BARRIER_PER_SKELETON = 0.03
const PACT_BARRIER_MS = 4000

export const CLASS_DEFS = {
  warrior: {
    name: 'Warrior',
    icon: 'rightHand',
    abilityIcon: 'rightHand',
    hpBonus: 15,
    defenseBonus: 2,
    damageMultiplier: 1.0,
    attackSpeedBonus: 0,
    tenacityChance: 0.15,
    critChance: 0,
    critMultiplier: 1,
    passive: 'Riposte — 15% resist. Blocks and wounds build 3 rage for a triple strike plus damage taken.',
    active: 'Iron Shield — immune to all damage (skill tree)',
  },
  rogue: {
    name: 'Rogue',
    icon: 'daggers',
    abilityIcon: 'daggers',
    hpBonus: 0,
    defenseBonus: 0,
    damageMultiplier: 1.1,
    attackSpeedBonus: 150,
    tenacityChance: 0,
    abilityName: 'Shadowstrike',
    abilityCooldown: 30000,
    abilityDuration: 0,
    abilityCharges: 2,
    critChance: 0.2,
    critMultiplier: 2.5,
    abilityMultiplier: 2.5,
    passive: 'Footwork — 5 strikes prime a dodge every 6s. Full combo reduces damage by 7% while recharging. Dodge to double your next hit.',
    active: 'Shadowstrike — next 2 attacks deal 2.5× damage (30s cooldown)',
  },
  deathknight: {
    name: 'Death Knight',
    icon: 'skull',
    abilityIcon: 'skull',
    hpBonus: -10,
    defenseBonus: 0,
    damageMultiplier: 1.25,
    attackSpeedBonus: 0,
    tenacityChance: 0,
    raisedDeadChance: 0.35,
    passive: 'Soul Pact — kills and volleys grant souls that empower skeletons. Spend 5 to survive at 1 HP. Each skeleton sacrificed shields 3% max HP for 4s.',
    active: 'Army of the Dead — sacrifice 10% current HP to raise skeletons.',
  },
}

class ClassManager extends EventEmitter {
  constructor() {
    super()
    this.selectedClass = null
    this._rage = 0
    this._counterDamage = 0
    this._combo = 0
    this._dodgeReadyAt = 0
    this._souls = 0
    this._volleyCount = 0

    // warrior
    this._shieldUntil = 0
    this._warCryUntil = 0
    this._warCryLevel = 0
    this._bashCharges = 0
    this._bashMult = 3
    this._berserkerUntil = 0
    this._berserkerLevel = 0
    this._ironWallCharges = 0
    this._hero = null

    // rogue — per-ability cooldowns + buff state
    this._skillCooldowns = new Map()
    this._shadowstrikeCharges = 0
    this._shadowstrikeMult = 2.5
    this._frenzyUntil = 0
    this._frenzyLevel = 0
    this._markedCharges = 0
    this._markedMult = 4
    this._barrierHp = 0
    this._barrierUntil = 0
    this._killingFrenzyUntil = 0
    this._killingFrenzyLevel = 0
    this._reaperUntil = 0
    this._reaperLevel = 0

    // death knight
    this._skeletonCount = 0
    this._skeletonIntervals = []
    this._dkBarrierHp = 0
    this._dkBarrierUntil = 0
    this._deathGripUntil = 0
    this._deathGripLevel = 0
    this._lichFormUntil = 0
    this._lichFormLevel = 0
    this._plagueUntil = 0
    this._plagueLevel = 0

    this._abilityCooldownEnd = 0

    // injected to avoid circular import
    this._enemy = null
  }

  setEnemy(enemy) {
    this._enemy = enemy
  }

  setHero(hero) {
    this._hero = hero
  }

  init(gameManager) {
    gameManager.on('enemyKilled', () => {
      if (this.selectedClass === 'deathknight') {
        this._souls = Math.min(5, this._souls + 1)
        this.raiseDeadCheck()
      }
      if (this.selectedClass === 'rogue' && this._killingFrenzyUntil > performance.now()) {
        const lvl = this._killingFrenzyLevel
        const maxCharges = [2, 3, 4][skillTreeManager.getLevel('rogue_base') - 1] ?? 2
        const previous = this._shadowstrikeCharges
        if (lvl >= 3) this._shadowstrikeCharges = maxCharges
        else this._shadowstrikeCharges = Math.min(this._shadowstrikeCharges + lvl, maxCharges)
        const restored = this._shadowstrikeCharges - previous
        if (restored > 0) this.emit('skillEffect', 'rogue_s3c', 'restore', restored)
        this.emit('classChanged')
      }
    })
  }

  // --- class selection ---

  selectClass(id) {
    if (id === this.selectedClass || (id !== null && !CLASS_DEFS[id])) return
    if (id !== null && !equipmentManager.canUseClass(id)) return
    this._reset()
    this.selectedClass = id
    if (id) skillTreeManager.autoInitBase(id)
    equipmentManager.recalculateBonuses()
    this.emit('classChanged')
  }

  forceDeselect() {
    if (this.selectedClass === null) return
    this._reset()
    this.selectedClass = null
    equipmentManager.recalculateBonuses()
    this.emit('classChanged')
  }

  onDeath() {
    this.emit('effectsReset')
    this._souls = 0
    this._rage = 0
    this._counterDamage = 0
    this._combo = 0
    this._riposte = false
    this.clearSkeletons()
  }

  resetRun() {
    this._reset()
    legacyForge.restore()
    this._skillCooldowns.clear()
    if (!equipmentManager.canUseClass(this.selectedClass)) this.selectedClass = null
    equipmentManager.recalculateBonuses()
    this.emit('classChanged')
  }

  _reset() {
    this.emit('effectsReset')
    this._rage = 0
    this._counterDamage = 0
    this._combo = 0
    this._riposte = false
    this._dodgeReadyAt = 0
    this._souls = 0
    this.clearSkeletons()
    clearTimeout(this._shieldExpireTimer)
    this._shieldUntil = 0
    this._warCryUntil = 0
    this._warCryLevel = 0
    this._bashCharges = 0
    this._bashMult = 3
    this._berserkerUntil = 0
    this._berserkerLevel = 0
    this._ironWallCharges = 0
    this._shadowstrikeCharges = 0
    this._shadowstrikeMult = 2.5
    this._frenzyUntil = 0
    this._frenzyLevel = 0
    this._markedCharges = 0
    this._markedMult = 4
    this._barrierHp = 0
    this._barrierUntil = 0
    this._killingFrenzyUntil = 0
    this._killingFrenzyLevel = 0
    this._reaperUntil = 0
    this._reaperLevel = 0
    this._dkBarrierHp = 0
    this._dkBarrierUntil = 0
    this._deathGripUntil = 0
    this._deathGripLevel = 0
    this._lichFormUntil = 0
    this._lichFormLevel = 0
    this._plagueUntil = 0
    this._plagueLevel = 0
    this._abilityCooldownEnd = 0
  }

  get _def() {
    return this.selectedClass ? CLASS_DEFS[this.selectedClass] : null
  }

  // --- stat getters ---

  getHpBonus() {
    return this._def?.hpBonus ?? 0
  }
  getDefenseBonus() {
    return this._def?.defenseBonus ?? 0
  }
  getDamageMultiplier() {
    const base = this._def?.damageMultiplier ?? 1.0
    const berserker =
      this._berserkerUntil > performance.now() && this._berserkerLevel > 0
        ? ([1.5, 1.75, 2.0][this._berserkerLevel - 1] ?? 1.5)
        : 1
    const lichForm =
      this._lichFormUntil > performance.now() && this._lichFormLevel > 0
        ? ([1.5, 1.75, 2.0][this._lichFormLevel - 1] ?? 1.5)
        : 1
    return base * berserker * lichForm
  }
  getAttackSpeedBonus() {
    return this._def?.attackSpeedBonus ?? 0
  }

  // --- combat hooks ---

  getResource() {
    switch (this.selectedClass) {
      case 'warrior':
        return { label: 'Rage', value: this._rage, max: 3 }
      case 'rogue':
        return { label: 'Combo', value: this._combo, max: 5 }
      case 'deathknight':
        return { label: 'Souls', value: this._souls, max: 5 }
      default:
        return null
    }
  }

  // Mitigation and armor resolve before this hook. Only the damage actually
  // suffered can be returned on a counter, never the boss's full attack stat.
  receiveHit(damage, hp, maxHp) {
    if (this.selectedClass === 'rogue' && this._combo === 5 && performance.now() < this._dodgeReadyAt)
      return Math.max(1, Math.round(damage * 0.93))
    if (this.selectedClass === 'warrior') {
      this._rage = Math.min(3, this._rage + 2)
      this._counterDamage = Math.min(maxHp, this._counterDamage + damage)
    }
    if (this.selectedClass === 'deathknight') {
      // Bone Armor protects actual HP after defense. Resolve the killing
      // hit first so the new ward only protects against subsequent blows.
      if (this.isSkillActive('dk_s2r')) {
        const absorbed = Math.min(damage, this._dkBarrierHp)
        this._dkBarrierHp -= absorbed
        this.emit('skillEffect', 'dk_s2r', 'absorb', absorbed)
        damage -= absorbed
      }
      if (damage >= hp && this._souls === 5) {
        this._souls = 0
        this._dkBarrierHp = Math.round(maxHp * PACT_BARRIER_PER_SKELETON * this._skeletonCount)
        this._dkBarrierUntil = performance.now() + PACT_BARRIER_MS / speedManager.multiplier
        this.clearSkeletons()
        this.emit('skillEffect', 'deathknight_passive', 'revive', 5)
        return hp - 1
      }
    }
    return damage
  }

  get isShieldActive() {
    return performance.now() < this._shieldUntil
  }

  checkShieldBlock() {
    if (this.selectedClass === 'rogue' && this._combo === 5 && performance.now() >= this._dodgeReadyAt) {
      this._combo = 0
      this._riposte = true
      this.emit('skillEffect', 'rogue_passive', 'dodge')
      this.emit('evade', 'dodge')
      this._dodgeReadyAt = performance.now() + 6000 / speedManager.multiplier
      this.emit('classChanged')
      return true
    }
    const shield = this.isShieldActive
    if (shield || this._ironWallCharges > 0) {
      if (!shield) this._ironWallCharges--
      this.emit('skillEffect', shield ? 'warrior_base' : 'warrior_s3r', 'block')
      this._rage = Math.min(3, this._rage + 1)
      this.emit('evade', 'block')
      this.emit('classChanged')
      return true
    }
    return false
  }

  checkTenacity() {
    const chance = this._def?.tenacityChance ?? 0
    return chance > 0 && Math.random() < chance
  }

  // Resolve the weapon's ordinary roll and class abilities independently.
  // Dodge and rage rewards cannot multiply each other on a class swap.
  classStrike(damage) {
    // Only ordinary weapon contacts carry these effects. Reflect, burn and
    // skeleton damage also hit the enemy, but never swing the hero's weapon.
    for (const id of ['warrior_s2l', 'warrior_s3l', 'rogue_s2l', 'dk_s3c']) {
      if (this.isSkillActive(id)) this.emit('skillEffect', id, 'strike')
    }
    if (this.selectedClass === 'warrior' && this._rage === 3) {
      this._rage = 0
      const counter = (2 * damage + this._counterDamage) * rekindle.skillMultiplier
      this._counterDamage = 0
      this.emit('skillEffect', 'warrior_passive', 'counter', counter)
      return damage + counter
    }
    if (this.selectedClass === 'rogue') {
      this._combo = Math.min(5, this._combo + 1)
      if (this._riposte) {
        this._riposte = false
        this.emit('skillEffect', 'rogue_passive', 'counter')
        return damage * (1 + rekindle.skillMultiplier)
      }
    }
    return damage
  }

  rollCrit() {
    if (this.selectedClass === 'warrior') {
      if (this._bashCharges > 0) {
        this._bashCharges--
        this.emit('skillEffect', 'warrior_s2r', 'strike', this._bashCharges)
        this.emit('classChanged')
        return this._bashMult * rekindle.skillMultiplier
      }
      return 1.0
    }
    if (this.selectedClass !== 'rogue') return 1.0
    const def = this._def
    if (this._markedCharges > 0) {
      this._markedCharges--
      this.emit('skillEffect', 'rogue_s2r', 'strike', this._markedCharges)
      this.emit('classChanged')
      return this._markedMult * rekindle.skillMultiplier
    }
    if (this._shadowstrikeCharges > 0) {
      this._shadowstrikeCharges--
      this.emit('skillEffect', 'rogue_base', 'strike', this._shadowstrikeCharges)
      this.emit('classChanged')
      return this._shadowstrikeMult * rekindle.skillMultiplier
    }
    const reaperActive = this._reaperUntil > performance.now() && this._reaperLevel > 0
    const critChance = this.getCritChance()
    const critMult = reaperActive ? [3, 3.5, 4][this._reaperLevel - 1] : def.critMultiplier
    if (Math.random() < critChance) {
      if (reaperActive) this.emit('skillEffect', 'rogue_s3r', 'strike')
      return critMult
    }
    return 1.0
  }

  getCritChance() {
    const reaper = this._reaperUntil > performance.now() ? [0.2, 0.3, 0.4][this._reaperLevel - 1] : 0
    return (this._def?.critChance ?? 0) + reaper
  }

  getSelectedClass() {
    return this.selectedClass
  }

  getSelectedClassDef() {
    return this.selectedClass ? CLASS_DEFS[this.selectedClass] : null
  }

  // --- ability ---

  getSkillCooldownRemaining(nodeId) {
    return Math.max(0, (this._skillCooldowns.get(nodeId) ?? 0) - performance.now())
  }

  getAbilityCooldownRemaining() {
    if (this.selectedClass === 'rogue') return this.getSkillCooldownRemaining('rogue_base')
    if (this.selectedClass === 'warrior') return this.getSkillCooldownRemaining('warrior_base')
    if (this.selectedClass === 'deathknight') return this.getSkillCooldownRemaining('dk_base')
    return Math.max(0, this._abilityCooldownEnd - performance.now())
  }

  get baseSkill() {
    return { rogue: 'rogue_base', warrior: 'warrior_base', deathknight: 'dk_base' }[this.selectedClass]
  }

  getEffectiveCooldown() {
    const level = skillTreeManager.getLevel(this.baseSkill)
    return level ? SKILL_TREE[this.baseSkill].cooldown(level) : 0
  }

  getRealCooldown() {
    return this.getEffectiveCooldown() / speedManager.multiplier
  }

  rescaleSkillCooldowns(oldMult, newMult) {
    const now = performance.now()
    const scale = (ts) => {
      const rem = ts - now
      return rem > 0 ? now + (rem * oldMult) / newMult : ts
    }
    for (const [id, end] of this._skillCooldowns) {
      const rem = end - now
      if (rem > 0) this._skillCooldowns.set(id, now + (rem * oldMult) / newMult)
    }
    const rem = this._abilityCooldownEnd - now
    if (rem > 0) this._abilityCooldownEnd = now + (rem * oldMult) / newMult
    this._dodgeReadyAt = scale(this._dodgeReadyAt)
    legacyForge.restore(legacyForge.remainingMs * oldMult / newMult)
    this._frenzyUntil = scale(this._frenzyUntil)
    this._barrierUntil = scale(this._barrierUntil)
    this._killingFrenzyUntil = scale(this._killingFrenzyUntil)
    this._reaperUntil = scale(this._reaperUntil)
    this._shieldUntil = scale(this._shieldUntil)
    if (this._shieldUntil > now) {
      clearTimeout(this._shieldExpireTimer)
      this._shieldExpireTimer = setTimeout(() => this.emit('classChanged'), this._shieldUntil - now)
    }
    this._warCryUntil = scale(this._warCryUntil)
    this._berserkerUntil = scale(this._berserkerUntil)
    this._dkBarrierUntil = scale(this._dkBarrierUntil)
    this._deathGripUntil = scale(this._deathGripUntil)
    this._lichFormUntil = scale(this._lichFormUntil)
    this._plagueUntil = scale(this._plagueUntil)
  }

  activateSkill(nodeId) {
    const lvl = skillTreeManager.getLevel(nodeId)
    if (lvl === 0) return false
    const nodeDef = SKILL_TREE[nodeId]
    if (nodeDef?.class !== this.selectedClass || !nodeDef?.cooldown) return false
    if (this.getSkillCooldownRemaining(nodeId) > 0) return false
    // A full squad needs no cast. Keep the summon ready for the next vacancy.
    if (nodeId === 'dk_base' && this._skeletonCount >= this._getMaxSkeletons()) return false
    const cd = nodeDef.cooldown(lvl) / speedManager.multiplier
    this._skillCooldowns.set(nodeId, performance.now() + cd)
    this._fireSkillEffect(nodeId, lvl)
    this.emit('abilityActivated', this.selectedClass, nodeId)
    this.emit('classChanged')
    return true
  }

  _fireSkillEffect(nodeId, lvl) {
    switch (nodeId) {
      case 'warrior_base':
        this._activateShield(lvl)
        break
      case 'warrior_s2l':
        this._activateWarCry(lvl)
        break
      case 'warrior_s2r':
        this._activateShieldBash(lvl)
        break
      case 'warrior_s3l':
        this._activateBerserker(lvl)
        break
      case 'warrior_s3c':
        this._activateRallyingCry(lvl)
        break
      case 'warrior_s3r':
        this._activateIronWall(lvl)
        break
      case 'dk_base':
        this.raiseArmy(lvl)
        break
      case 'dk_s2l':
        this._activateSoulDrain(lvl)
        break
      case 'dk_s2r':
        this._activateBoneArmor(lvl)
        break
      case 'dk_s3l':
        this._activateDeathGrip(lvl)
        break
      case 'dk_s3c':
        this._activateLichForm(lvl)
        break
      case 'dk_s3r':
        this._activatePlagueAura(lvl)
        break
      case 'rogue_base':
        this._activateShadowstrike(lvl)
        break
      case 'rogue_s2l':
        this._activateBattleFrenzy(lvl)
        break
      case 'rogue_s2r':
        this._activateMarkedForDeath(lvl)
        break
      case 'rogue_s3l':
        this._activateShadowBarrier(lvl)
        break
      case 'rogue_s3c':
        this._activateKillingFrenzy(lvl)
        break
      case 'rogue_s3r':
        this._activateReapersTouch(lvl)
        break
    }
  }

  activateAbility() {
    return this.activateSkill(this.baseSkill)
  }

  _activateShield(lvl) {
    const dur = ([4000, 5000, 6000][lvl - 1] ?? 4000) / speedManager.multiplier
    clearTimeout(this._shieldExpireTimer)
    this._shieldUntil = performance.now() + dur
    this._shieldExpireTimer = setTimeout(() => this.emit('classChanged'), dur)
  }

  _activateWarCry(lvl) {
    const dur = ([5000, 8000, 10000][lvl - 1] ?? 5000) / speedManager.multiplier
    this._warCryUntil = performance.now() + dur
    this._warCryLevel = lvl
  }

  _activateShieldBash(lvl) {
    this._bashCharges = [2, 3, 4][lvl - 1] ?? 2
    this._bashMult = [3, 3, 4][lvl - 1] ?? 3
  }

  _activateBerserker(lvl) {
    const dur = ([8000, 10000, 12000][lvl - 1] ?? 8000) / speedManager.multiplier
    this._berserkerUntil = performance.now() + dur
    this._berserkerLevel = lvl
  }

  _activateRallyingCry(lvl) {
    const ratio = [0.2, 0.35, 0.5][lvl - 1] ?? 0.2
    if (!this._hero) return
    const before = this._hero.hp
    this._hero.heal(Math.round(this._hero.maxHp * ratio))
    this.emit('skillEffect', 'warrior_s3c', 'rally', this._hero.hp - before)
  }

  _activateIronWall(lvl) {
    this._ironWallCharges = [1, 2, 3][lvl - 1] ?? 1
  }

  _activateShadowstrike(lvl) {
    this._shadowstrikeCharges = [2, 3, 4][lvl - 1]
    this._shadowstrikeMult = [2.5, 3.0, 4.0][lvl - 1]
  }

  _activateBattleFrenzy(lvl) {
    const dur = [5000, 6000, 7000][lvl - 1] / speedManager.multiplier
    this._frenzyUntil = performance.now() + dur
    this._frenzyLevel = lvl
  }

  _activateMarkedForDeath(lvl) {
    this._markedCharges = [2, 3, 4][lvl - 1]
    this._markedMult = [4, 5, 6][lvl - 1]
  }

  _activateShadowBarrier(lvl) {
    this._barrierHp = Math.round((this._hero?.maxHp ?? 60) * [0.5, 0.8, 1.1][lvl - 1])
    this._barrierUntil = performance.now() + [6000, 9000, 12000][lvl - 1] / speedManager.multiplier
  }

  _activateKillingFrenzy(lvl) {
    this._killingFrenzyUntil = performance.now() + 10000 / speedManager.multiplier
    this._killingFrenzyLevel = lvl
  }

  _activateReapersTouch(lvl) {
    const dur = [6000, 8000, 10000][lvl - 1] / speedManager.multiplier
    this._reaperUntil = performance.now() + dur
    this._reaperLevel = lvl
  }

  isSkillActive(nodeId) {
    const now = performance.now()
    switch (nodeId) {
      case 'dk_base':
        return this._skeletonCount > 0
      case 'dk_s2r':
        return this._dkBarrierHp > 0 && now < this._dkBarrierUntil
      case 'dk_s3l':
        return this._deathGripUntil > now
      case 'dk_s3c':
        return this._lichFormUntil > now
      case 'dk_s3r':
        return this._plagueUntil > now
      case 'warrior_base':
        return this.isShieldActive
      case 'warrior_s2l':
        return this._warCryUntil > now
      case 'warrior_s3l':
        return this._berserkerUntil > now
      case 'rogue_s2l':
        return this._frenzyUntil > now
      case 'rogue_s3l':
        return this._barrierHp > 0 && this._barrierUntil > now
      case 'rogue_s3c':
        return this._killingFrenzyUntil > now
      case 'rogue_s3r':
        return this._reaperUntil > now
      default:
        return false
    }
  }

  getChargesFor(nodeId) {
    if (nodeId === 'dk_base') return this._skeletonCount
    if (nodeId === 'warrior_s2r') return this._bashCharges
    if (nodeId === 'warrior_s3r') return this._ironWallCharges
    if (nodeId === 'rogue_base') return this._shadowstrikeCharges
    if (nodeId === 'rogue_s2r') return this._markedCharges
    return null
  }

  getBattleFrenzyMultiplier() {
    if (this._warCryUntil > performance.now()) return [1.8, 1.8, 2][this._warCryLevel - 1]
    if (!this._frenzyUntil || performance.now() > this._frenzyUntil) return 1
    return 1 + ([0.4, 0.5, 0.6][this._frenzyLevel - 1] ?? 0.4)
  }

  consumeShadowBarrier(dmg) {
    if (this._barrierHp <= 0 || performance.now() > this._barrierUntil) return dmg
    const absorbed = Math.min(dmg, this._barrierHp)
    this._barrierHp -= absorbed
    if (absorbed > 0) this.emit('skillEffect', 'rogue_s3l', 'absorb', absorbed)
    return dmg - absorbed
  }

  getDKLifestealBonus() {
    if (this._deathGripUntil <= performance.now() || this._deathGripLevel === 0) return 0
    return [0.2, 0.25, 0.3][this._deathGripLevel - 1] ?? 0.2
  }

  getPlagueAuraMult() {
    if (this._plagueUntil <= performance.now() || this._plagueLevel === 0) return 1
    return 1 + ([0.6, 1.0, 1.5][this._plagueLevel - 1] ?? 0.6)
  }

  getShieldReflectRatio() {
    return this.isShieldActive ? skillTreeManager.getWarriorReflectRatio() : 0
  }

  // --- skeleton mechanics ---

  get skeletons() {
    return this._skeletonCount
  }

  _getMaxSkeletons() {
    const lvl = skillTreeManager.getLevel('dk_base')
    return [3, 4, 5][lvl - 1] ?? 3
  }

  raiseDeadCheck() {
    if (this._skeletonCount >= this._getMaxSkeletons()) return
    if (Math.random() < CLASS_DEFS.deathknight.raisedDeadChance) this._raiseSkeleton()
  }

  raiseArmy(lvl) {
    const max = lvl ? ([3, 4, 5][lvl - 1] ?? 3) : this._getMaxSkeletons()
    if (this._skeletonCount >= max) return
    const before = this._hero?.hp
    this._hero?.sacrifice(0.1)
    this.emit('skillEffect', 'dk_base', 'summon', before - this._hero?.hp || 0)
    while (this._skeletonCount < max) this._raiseSkeleton()
  }

  _activateSoulDrain(lvl) {
    if (!this._enemy || this._enemy.hp <= 0) return
    const ratios = this._enemy.isBoss ? [0.04, 0.07, 0.1] : [0.15, 0.25, 0.4]
    const ratio = ratios[lvl - 1] ?? ratios[0]
    const damage = Math.max(1, Math.floor(this._enemy.hp * ratio))
    this.emit('skillEffect', 'dk_s2l', 'drain', damage)
    this._enemy.takeDamage(damage, 'drain')
  }

  _activateBoneArmor(lvl) {
    this._dkBarrierHp = Math.round((this._hero?.maxHp ?? 60) * [0.5, 0.75, 1][lvl - 1])
    const dur = ([8000, 10000, 12000][lvl - 1] ?? 8000) / speedManager.multiplier
    this._dkBarrierUntil = performance.now() + dur
  }

  _activateDeathGrip(lvl) {
    const dur = ([8000, 10000, 12000][lvl - 1] ?? 8000) / speedManager.multiplier
    this._deathGripUntil = performance.now() + dur
    this._deathGripLevel = lvl
  }

  _activateLichForm(lvl) {
    const dur = ([8000, 10000, 12000][lvl - 1] ?? 8000) / speedManager.multiplier
    this._lichFormUntil = performance.now() + dur
    this._lichFormLevel = lvl
  }

  _activatePlagueAura(lvl) {
    const dur = ([10000, 12000, 15000][lvl - 1] ?? 10000) / speedManager.multiplier
    this._plagueUntil = performance.now() + dur
    this._plagueLevel = lvl
  }

  _raiseSkeleton() {
    const slotIndex = this._skeletonIntervals.length
    const handle = setInterval(
      () => {
        if (!this._enemy || this._enemy.hp <= 0) return
        const baseDmg =
          BASE_DAMAGE +
          equipmentManager.attackBonus +
          tokenTreeManager.getAttackBonus() +
          heroLevelManager.getAttackBonus() +
          upgradeManager.getEffect('flatDamage')
        const lvl = skillTreeManager.getLevel('dk_base')
        const baseRatio = [0.3, 0.35, 0.4][lvl - 1] ?? 0.3
        // The first skeleton leads each volley. Gain one soul per volley,
        // regardless of army size, so a life cannot be restored every attack.
        if (slotIndex === 0) {
          this._souls = Math.min(5, this._souls + 1)
          this._volleyCount = (this._volleyCount + 1) % 3
        }
        const attack = baseDmg * tokenTreeManager.getDamageMultiplier() * rekindle.damageMultiplier
        const plague = this.getPlagueAuraMult()
        const mult = baseRatio * plague * (1 + this._souls * 0.1) * rekindle.skillMultiplier
        const dmg = Math.max(1, Math.round(attack * mult))
        // Damage can synchronously replace the target. Announce this slot first.
        this.emit('skillEffect', plague > 1 ? 'dk_s3r' : 'dk_base', 'volley', slotIndex)
        const target = this._enemy
        const encounter = target.encounterId
        const imprint = slotIndex === 0 && this._volleyCount === 0 && this.selectedClass === 'deathknight'
        target.takeDamage(dmg, 'spirit')
        if (imprint) legacyForge.trigger('deathknight', target, encounter, attack * this.getDamageMultiplier(), this._hero)
        this.emit('skeletonAttack', slotIndex)
      },
      Math.round(SKELETON_ATTACK_INTERVAL / speedManager.multiplier)
    )
    this._skeletonIntervals.push(handle)
    this._skeletonCount++
    this.emit('skillEffect', 'dk_base', 'rise', slotIndex)
    this.emit('classChanged')
  }

  clearSkeletons() {
    for (const h of this._skeletonIntervals) clearInterval(h)
    this._skeletonIntervals = []
    const had = this._skeletonCount
    this._skeletonCount = 0
    this._volleyCount = 0
    if (had > 0) this.emit('classChanged')
  }

  // --- persistence ---

  getSerializableState() {
    const remainingMs = {}
    for (const id of this._skillCooldowns.keys()) {
      const left = this.getSkillCooldownRemaining(id)
      if (left > 0) remainingMs[id] = Math.ceil(left)
    }
    return { selectedClass: this.selectedClass, remainingMs, legacyMs: Math.ceil(legacyForge.remainingMs), savedAt: Date.now() }
  }

  loadState(data) {
    if (!data) return
    this._reset()
    this._skillCooldowns.clear()
    const saved = data.selectedClass
    this.selectedClass = equipmentManager.canUseClass(saved) ? saved : null
    if (this.selectedClass) skillTreeManager.autoInitBase(this.selectedClass)
    equipmentManager.recalculateBonuses()

    // v1 used absolute wall-clock deadlines. Only read wall time when
    // crossing the save boundary. Even a clock rollback costs at most one CD.
    const wall = Date.now()
    const elapsed = Number.isFinite(data.savedAt) ? Math.max(0, wall - data.savedAt) : 0
    legacyForge.restore(Number.isFinite(data.legacyMs) ? data.legacyMs - elapsed : 0)
    const now = performance.now()
    for (const [id, value] of Object.entries(data.remainingMs ?? data.cooldowns ?? {})) {
      const rank = skillTreeManager.getLevel(id)
      if (!Object.hasOwn(SKILL_TREE, id) || !rank || !Number.isFinite(value)) continue
      const max = SKILL_TREE[id].cooldown(rank) / speedManager.multiplier
      const left = Math.min(max, data.remainingMs ? value - elapsed : value - wall)
      if (left > 0) this._skillCooldowns.set(id, now + left)
    }
  }
}

export const classManager = new ClassManager()
