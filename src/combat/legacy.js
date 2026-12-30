import { gameManager } from '../core/gameManager.js'
import { rekindle } from '../core/reforgeJourney.js'
import { speedManager } from '../core/speedManager.js'
import { equipmentManager } from '../items/equipmentManager.js'

export const LEGACY_EFFECTS = Object.freeze({
  emberblade: 'Burn for 100% ATK.',
  daggers: 'Strike twice for 45% ATK each.',
  bloodaxe: 'Hit for 50% ATK and heal 4% max HP.',
  spear: 'Hit for 60% ATK, doubled above half HP.',
  maul: 'Crit for 85% ATK and break two plates.',
  hammer: 'Hit for 45% ATK. Delay one swing by 40% (10% on bosses).',
})

// One clock across all presets, classes and enemies. Like skill cooldowns,
// only the remaining duration crosses a save boundary.
let readyAt = 0
export const legacyForge = {
  get remainingMs() {
    return Math.max(0, readyAt - performance.now())
  },

  restore(ms = 0) {
    const duration = Math.min(6000 / speedManager.multiplier, Math.max(0, ms))
    readyAt = performance.now() + (Number.isFinite(duration) ? duration : 0)
  },

  trigger(role, target, encounterId, attack, hero) {
    const id = rekindle.legacy
    if (!rekindle.count || !Object.hasOwn(LEGACY_EFFECTS, id) || this.remainingMs > 0) return
    const weapon = equipmentManager.getSlot('leftHand')
    if (!weapon || weapon.unique === id) return
    // A killing hit can synchronously replace the monster inside the same object.
    const alive = () => target.encounterId === encounterId && target.hp > 0
    if (!alive()) return
    this.restore(6000 / speedManager.multiplier)
    let power = 1
    let heal = id === 'bloodaxe' ? 4 : 0
    for (const temper of rekindle.tempers) {
      if (temper === 'power') power += 0.25
      if (temper === 'heal') heal += 3
    }
    gameManager.emit('legacy', { id, role, encounterId })
    if (heal && hero && hero.hp > 0 && hero.hp < hero.maxHp) {
      hero.heal(Math.round(hero.maxHp * heal / 100))
    }

    // Echoes use pre-crit attack, never counter damage or lifesteal. Route
    // hits through boss defenses so the imprint still counters its signature foe.
    const damage = (ratio) => Math.max(1, Math.round(attack * ratio * power))
    const hit = (ratio, kind = 'normal') => {
      if (alive()) target.takeDamage(damage(ratio), kind, id)
    }
    switch (id) {
      case 'emberblade':
        if (alive()) target.ignite(damage(1))
        break
      case 'daggers':
        hit(0.45)
        hit(0.45)
        break
      case 'bloodaxe':
        hit(0.5)
        break
      case 'spear':
        hit(target.hp > target.maxHp / 2 ? 1.2 : 0.6)
        break
      case 'maul':
        hit(0.85, 'crit')
        break
      case 'hammer':
        hit(0.45, 'frost')
        if (alive()) target.delaySwing()
        break
    }
  },
}
