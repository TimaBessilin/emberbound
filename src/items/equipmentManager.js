import { armorBonuses } from './sets.js'
import { BALANCE } from '../core/balance.js'
import { ARMOR_SLOTS, CLASS_ARMOR_TYPE, getItemGroup } from './itemData.js'

class EquipmentManager {
  constructor() {
    // slot → item | null
    this._slots = {
      leftHand: null,
      rightHand: null,
      helmet: null,
      bodyArmor: null,
      boots: null,
      coat: null,
      bag: null,
      ring: null,
    }
    this.attackBonus = 0
    this.defenseBonus = 0
    this.maxScrapsBonus = 0
    this.hpRegenBonus = 0
    this.setHpBonus = 0
    this.attackSpeedBonus = 0
    this.lifestealBonus = 0
    this._classManager = null
  }

  setClassManager(cm) {
    this._classManager = cm
  }

  countArmorType(armorType) {
    let n = 0
    for (const type of ARMOR_SLOTS) {
      if ((this._slots[type]?.armorType ?? null) === armorType) n++
    }
    return n
  }

  isSetComplete(armorType) {
    return this.countArmorType(armorType) === 4
  }

  canUseClass(id) {
    return Object.hasOwn(CLASS_ARMOR_TYPE, id) && this.countArmorType(CLASS_ARMOR_TYPE[id]) >= 2
  }

  getSlot(type) {
    return this._slots[type] ?? null
  }

  hasUnique(id) {
    return Object.values(this._slots).some((item) => item?.unique === id)
  }

  // Quickness shortens the swing. Frost still needs time to form at the speed cap.
  hitDelay(interval) {
    return Math.max(300, interval) + (this.getSlot('leftHand')?.unique === 'hammer' ? BALANCE.HAMMER_RECOVERY_MS : 0)
  }

  equip(item) {
    const previous = this.getSlot(item.type)
    this._slots[item.type] = item
    const cls = this._classManager?.selectedClass
    if (cls && !this.canUseClass(cls)) this._classManager.forceDeselect()
    this.recalculateBonuses()
    return previous
  }

  clearAll() {
    for (const key of Object.keys(this._slots)) this._slots[key] = null
    this._classManager?.forceDeselect()
    this.recalculateBonuses()
  }

  getSerializableState() {
    return { slots: { ...this._slots } }
  }

  loadState(data) {
    if (!data?.slots) return
    for (const [type, item] of Object.entries(data.slots)) {
      this._slots[type] = item ?? null
    }
    this.recalculateBonuses()
  }

  recalculateBonuses() {
    let atk = 0,
      def = 0,
      bag = 0,
      regen = 0,
      setHp = 0,
      speed = 0
    for (const item of Object.values(this._slots)) {
      if (!item) continue
      const group = getItemGroup(item.type)
      const affix = item.affix
      if (Number.isSafeInteger(affix?.value) && affix.value > 0) {
        if (affix.id === 'might') atk += affix.value
        if (affix.id === 'vigor') setHp += affix.value
        if (affix.id === 'haste') speed += affix.value
      }
      if (group === 'weapon') atk += item.value
      if (group === 'armor') def += item.value
      if (item.type === 'bag') bag += item.value
      if (item.type === 'ring') regen += item.value
      if (item.enchantment?.id === 'vital') regen += 5
    }

    const heavy = this.countArmorType('heavy')
    const light = this.countArmorType('light')
    const death = this.countArmorType('death')
    const bonus = armorBonuses(heavy, light, death)
    const cls = this._classManager?.selectedClass

    this.attackBonus = atk + bonus.attack + (cls === 'rogue' ? light * 8 : 0)
    this.defenseBonus = def + bonus.defense + (cls === 'warrior' ? heavy * 5 : 0)
    this.attackSpeedBonus = speed + bonus.speed - (this.hasUnique('maul') ? 100 : 0)
    this.lifestealBonus = bonus.lifesteal + (this.hasUnique('bloodaxe') ? 0.07 : 0)
    this.setHpBonus = setHp + bonus.hp + (cls === 'deathknight' ? death * 12 : 0)
    this.maxScrapsBonus = bag
    this.hpRegenBonus = regen
  }
}

export const equipmentManager = new EquipmentManager()
