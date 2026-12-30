import { gameManager } from './gameManager.js'
import { EventEmitter } from './eventEmitter.js'

export const SKILL_TREE = {
  // === WARRIOR — ability tree ===
  warrior_base: {
    class: 'warrior',
    label: 'Iron Shield',
    icon: 'rightHand',
    costs: [0, 5, 12],
    maxLevel: 3,
    requires: [],
    row: 0,
    col: 1,
    cooldown: (lvl) => [35000, 28000, 22000][lvl - 1],
    desc: (lvl) =>
      [
        'Immune for 4s. Cooldown 35s',
        'Immune for 5s. Cooldown 28s',
        'Immune 6s + reflect 15% damage. Cooldown 22s',
      ][lvl - 1],
  },
  warrior_s2l: {
    class: 'warrior',
    label: 'War Cry',
    icon: 'crown',
    costs: [4, 8, 16],
    maxLevel: 3,
    requires: ['warrior_base'],
    row: 1,
    col: 0,
    cooldown: (lvl) => [25000, 20000, 15000][lvl - 1],
    desc: (lvl) =>
      [
        'Attack speed +80% for 5s. Cooldown 25s',
        'Attack speed +80% for 8s. Cooldown 20s',
        'Attack speed +100% for 10s. Cooldown 15s',
      ][lvl - 1],
  },
  warrior_s2r: {
    class: 'warrior',
    label: 'Shield Bash',
    icon: 'hammer',
    costs: [4, 8, 16],
    maxLevel: 3,
    requires: ['warrior_base'],
    row: 1,
    col: 2,
    cooldown: (lvl) => [18000, 15000, 12000][lvl - 1],
    desc: (lvl) =>
      [
        'Next 2 attacks deal 3× damage. Cooldown 18s',
        'Next 3 attacks deal 3× damage. Cooldown 15s',
        'Next 4 attacks deal 4× damage. Cooldown 12s',
      ][lvl - 1],
  },
  warrior_s3l: {
    class: 'warrior',
    label: 'Berserker',
    icon: 'flame',
    costs: [8, 13, 20],
    maxLevel: 3,
    requires: ['warrior_s2l'],
    row: 2,
    col: 0,
    cooldown: (lvl) => [30000, 24000, 18000][lvl - 1],
    desc: (lvl) =>
      [
        'Deal +50% damage for 8s. Cooldown 30s',
        'Deal +75% damage for 10s. Cooldown 24s',
        'Deal +100% damage for 12s. Cooldown 18s',
      ][lvl - 1],
  },
  warrior_s3c: {
    class: 'warrior',
    label: 'Rallying Cry',
    icon: 'heart',
    costs: [11, 17, 25],
    maxLevel: 3,
    requires: ['warrior_s2l', 'warrior_s2r'],
    row: 2,
    col: 1,
    cooldown: (lvl) => [40000, 32000, 25000][lvl - 1],
    desc: (lvl) =>
      [
        'Restore 20% of max HP. Cooldown 40s',
        'Restore 35% of max HP. Cooldown 32s',
        'Restore 50% of max HP. Cooldown 25s',
      ][lvl - 1],
  },
  warrior_s3r: {
    class: 'warrior',
    label: 'Iron Wall',
    icon: 'bodyArmor',
    costs: [8, 13, 20],
    maxLevel: 3,
    requires: ['warrior_s2r'],
    row: 2,
    col: 2,
    cooldown: (lvl) => [28000, 24000, 20000][lvl - 1],
    desc: (lvl) =>
      [
        'Block the next hit. Cooldown 28s',
        'Block the next 2 hits. Cooldown 24s',
        'Block the next 3 hits. Cooldown 20s',
      ][lvl - 1],
  },

  // === ROGUE — ability tree ===
  rogue_base: {
    class: 'rogue',
    label: 'Shadowstrike',
    icon: 'daggers',
    costs: [0, 5, 12],
    maxLevel: 3,
    requires: [],
    row: 0,
    col: 1,
    cooldown: (lvl) => [30000, 25000, 20000][lvl - 1],
    desc: (lvl) =>
      [
        'Next 2 attacks deal 2.5× damage. Cooldown 30s',
        'Next 3 attacks deal 3× damage. Cooldown 25s',
        'Next 4 attacks deal 4× damage. Cooldown 20s',
      ][lvl - 1],
  },
  rogue_s2l: {
    class: 'rogue',
    label: 'Battle Frenzy',
    icon: 'boots',
    costs: [4, 8, 16],
    maxLevel: 3,
    requires: ['rogue_base'],
    row: 1,
    col: 0,
    cooldown: (lvl) => [25000, 20000, 15000][lvl - 1],
    desc: (lvl) =>
      [
        'Attack speed +40% for 5s. Cooldown 25s',
        'Attack speed +50% for 6s. Cooldown 20s',
        'Attack speed +60% for 7s. Cooldown 15s',
      ][lvl - 1],
  },
  rogue_s2r: {
    class: 'rogue',
    label: 'Marked for Death',
    icon: 'skull',
    costs: [4, 8, 16],
    maxLevel: 3,
    requires: ['rogue_base'],
    row: 1,
    col: 2,
    cooldown: (lvl) => [20000, 18000, 15000][lvl - 1],
    desc: (lvl) =>
      [
        'Next 2 attacks deal 4× damage. Cooldown 20s',
        'Next 3 attacks deal 5× damage. Cooldown 18s',
        'Next 4 attacks deal 6× damage. Cooldown 15s',
      ][lvl - 1],
  },
  rogue_s3l: {
    class: 'rogue',
    label: 'Shadow Barrier',
    icon: 'rightHand',
    costs: [8, 13, 20],
    maxLevel: 3,
    requires: ['rogue_s2l'],
    row: 2,
    col: 0,
    cooldown: (lvl) => [35000, 28000, 22000][lvl - 1],
    desc: (lvl) =>
      [
        'Barrier of 50% max HP for 6s. Cooldown 35s',
        'Barrier of 80% max HP for 9s. Cooldown 28s',
        'Barrier of 110% max HP for 12s. Cooldown 22s',
      ][lvl - 1],
  },
  rogue_s3c: {
    class: 'rogue',
    label: 'Killing Frenzy',
    icon: 'emberblade',
    costs: [11, 17, 25],
    maxLevel: 3,
    requires: ['rogue_s2l', 'rogue_s2r'],
    row: 2,
    col: 1,
    cooldown: (lvl) => [40000, 32000, 25000][lvl - 1],
    desc: (lvl) =>
      [
        'Each kill for 10s restores 1 Shadowstrike charge. Cooldown 40s',
        'Each kill for 10s restores 2 charges. Cooldown 32s',
        'Each kill for 10s restores all charges. Cooldown 25s',
      ][lvl - 1],
  },
  rogue_s3r: {
    class: 'rogue',
    label: "Reaper's Touch",
    icon: 'crown',
    costs: [8, 13, 20],
    maxLevel: 3,
    requires: ['rogue_s2r'],
    row: 2,
    col: 2,
    cooldown: (lvl) => [30000, 25000, 20000][lvl - 1],
    desc: (lvl) =>
      [
        'Crit chance +20%, crit deals 3× damage for 6s. Cooldown 30s',
        'Crit chance +30%, crit deals 3.5× damage for 8s. Cooldown 25s',
        'Crit chance +40%, crit deals 4× damage for 10s. Cooldown 20s',
      ][lvl - 1],
  },

  // === DEATH KNIGHT — ability tree ===
  dk_base: {
    class: 'deathknight',
    label: 'Army of the Dead',
    icon: 'skull',
    costs: [0, 5, 12],
    maxLevel: 3,
    requires: [],
    row: 0,
    col: 1,
    cooldown: (lvl) => [55000, 45000, 35000][lvl - 1],
    desc: (lvl) =>
      [
        'Fill up to 3 slots at 30% ATK. Costs 10% current HP. Waits if full. Cooldown 55s',
        'Fill up to 4 slots at 35% ATK. Costs 10% current HP. Waits if full. Cooldown 45s',
        'Fill up to 5 slots at 40% ATK. Costs 10% current HP. Waits if full. Cooldown 35s',
      ][lvl - 1],
  },
  dk_s2l: {
    class: 'deathknight',
    label: 'Soul Drain',
    icon: 'essence',
    costs: [4, 8, 16],
    maxLevel: 3,
    requires: ['dk_base'],
    row: 1,
    col: 0,
    cooldown: (lvl) => [18000, 14000, 10000][lvl - 1],
    desc: (lvl) =>
      [
        'Drain 15% of current HP, 4% on bosses. Cooldown 18s',
        'Drain 25% of current HP, 7% on bosses. Cooldown 14s',
        'Drain 40% of current HP, 10% on bosses. Cooldown 10s',
      ][lvl - 1],
  },
  dk_s2r: {
    class: 'deathknight',
    label: 'Bone Armor',
    icon: 'bodyArmor',
    costs: [4, 8, 16],
    maxLevel: 3,
    requires: ['dk_base'],
    row: 1,
    col: 2,
    cooldown: (lvl) => [25000, 20000, 15000][lvl - 1],
    desc: (lvl) =>
      [
        'After defense, shield 50% max HP for 8s. Cooldown 25s',
        'After defense, shield 75% max HP for 10s. Cooldown 20s',
        'After defense, shield 100% max HP for 12s. Cooldown 15s',
      ][lvl - 1],
  },
  dk_s3l: {
    class: 'deathknight',
    label: 'Death Grip',
    icon: 'ring',
    costs: [8, 13, 20],
    maxLevel: 3,
    requires: ['dk_s2l'],
    row: 2,
    col: 0,
    cooldown: (lvl) => [28000, 22000, 16000][lvl - 1],
    desc: (lvl) =>
      [
        'Heal 20% of damage dealt for 8s. Cooldown 28s',
        'Heal 25% of damage dealt for 10s. Cooldown 22s',
        'Heal 30% of damage dealt for 12s. Cooldown 16s',
      ][lvl - 1],
  },
  dk_s3c: {
    class: 'deathknight',
    label: 'Lich Form',
    icon: 'crown',
    costs: [11, 17, 25],
    maxLevel: 3,
    requires: ['dk_s2l', 'dk_s2r'],
    row: 2,
    col: 1,
    cooldown: (lvl) => [40000, 32000, 25000][lvl - 1],
    desc: (lvl) =>
      [
        'Deal +50% damage for 8s. Cooldown 40s',
        'Deal +75% damage for 10s. Cooldown 32s',
        'Deal +100% damage for 12s. Cooldown 25s',
      ][lvl - 1],
  },
  dk_s3r: {
    class: 'deathknight',
    label: 'Plague Aura',
    icon: 'flame',
    costs: [8, 13, 20],
    maxLevel: 3,
    requires: ['dk_s2r'],
    row: 2,
    col: 2,
    cooldown: (lvl) => [28000, 22000, 16000][lvl - 1],
    desc: (lvl) =>
      [
        'Skeleton damage +60% for 10s. Cooldown 28s',
        'Skeleton damage +100% for 12s. Cooldown 22s',
        'Skeleton damage +150% for 15s. Cooldown 16s',
      ][lvl - 1],
  },
}

class SkillTreeManager extends EventEmitter {
  constructor() {
    super()
    this._levels = new Map()
  }

  getLevel(id) {
    return this._levels.get(id) ?? 0
  }
  isPurchased(id) {
    return this.getLevel(id) >= 1
  }
  isMaxed(id) {
    return this.getLevel(id) >= (SKILL_TREE[id]?.maxLevel ?? 0)
  }
  getCost(id) {
    return SKILL_TREE[id]?.costs[this.getLevel(id)] ?? Infinity
  }

  prereqsMet(id) {
    return (SKILL_TREE[id]?.requires ?? []).every((r) => this.getLevel(r) >= 1)
  }

  canBuy(id) {
    if (!Object.hasOwn(SKILL_TREE, id)) return false
    if (!this.getLevel(id) && !SKILL_TREE[id].requires.length) return false
    if (this.isMaxed(id)) return false
    if (gameManager.essence < this.getCost(id)) return false
    return this.prereqsMet(id)
  }

  buy(id) {
    if (!this.canBuy(id)) return false
    gameManager.spendEssence(this.getCost(id))
    this._levels.set(id, this.getLevel(id) + 1)
    this.emit('treeChanged')
    return true
  }

  autoInitBase(cls) {
    const id = { warrior: 'warrior_base', rogue: 'rogue_base', deathknight: 'dk_base' }[cls]
    if (id && this.getLevel(id) === 0) this._levels.set(id, 1)
  }

  getWarriorReflectRatio() {
    return this.getLevel('warrior_base') >= 3 ? 0.15 : 0
  }

  // --- shared ---

  nodesForClass(cls) {
    return Object.entries(SKILL_TREE).filter(([, n]) => n.class === cls)
  }

  getSerializableState() {
    return { levels: Object.fromEntries(this._levels) }
  }

  loadState(data) {
    if (!data?.levels) return
    // costs for nodes removed in the 3-layer restructure
    const LEGACY_COSTS = { warrior_s1: 3, rogue_s1: 3, dk_s1: 3 }
    for (const [id, lvl] of Object.entries(data.levels)) {
      if (Object.hasOwn(SKILL_TREE, id) && Number.isInteger(lvl) && lvl > 0) {
        this._levels.set(id, Math.min(lvl, SKILL_TREE[id].maxLevel))
      } else if (LEGACY_COSTS[id] && lvl > 0) {
        gameManager.addTokens(LEGACY_COSTS[id])
      }
    }
  }
}

export const skillTreeManager = new SkillTreeManager()
