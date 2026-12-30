import { REGION_GATES } from '../core/balance.js'
import { bloodBalance } from '../core/bloodBalance.js'

// One pattern per encounter. Only a damaging hit or an enemy swing advances
// it, so inspecting a boss, changing speed or opening a menu costs no turns.
const roster = [
  ['Goblin King', king],
  ['Dark Knight', knight],
  ['Stone Troll', troll],
  ['Wyvern', wyvern],
  ['Death Lord', lord],
  ['Ancient Dragon', dragon],
]

export const BOSS_NAMES = roster.map(([name]) => name)

// Shared by the route planner and live intent. Blood moves occupy an
// existing swing so hunt deadlines and attack timers never drift apart.
export const BLOOD_MOVES = {
  'Goblin King': { name: 'Mob rush', hint: 'Each swing calls a guard, up to four. Land eight hits between swings to drive them back.' },
  'Dark Knight': { name: 'Riposte', hint: 'Six weapon hits between swings trigger a counter. Favor heavy blows, burn or spirits.' },
  'Stone Troll': { name: 'Stone graft', hint: 'Heals on each armored swing. Break plates with rapid hits, burn or Stonebreaker.' },
  Wyvern: { name: 'Wind shear', hint: 'Resists weapon hits in flight. Frost grounds it. Burn, spirits and reflected damage bypass the wind.' },
  'Death Lord': { name: 'Soul siphon', hint: 'Steals part of your healing. Burn or reflect to break seals. Prefer shields to healing.' },
  'Ancient Dragon': { name: 'Cinder fury', hint: 'At half HP, attacks grow stronger each swing. Interrupt breath and burst during the tail sweep.' },
}

function indexForWave(wave) {
  return (Math.ceil(wave / 5) - 1) % roster.length
}

export function bossNameForWave(wave) {
  return BOSS_NAMES[indexForWave(wave)]
}

function percentLabel(fraction) {
  return Math.round(100 * fraction) + '%'
}

function hit(amount, multiplier) {
  return Math.max(1, Math.round(amount * multiplier))
}

export function createBossMechanics(wave, hunted = false, blood = false) {
  const [name, build] = roster[indexForWave(wave)]
  const extra = blood ? BLOOD_MOVES[name] : null
  const pattern = build(wave, hunted, extra, blood ? bloodBalance(wave) : null)
  let swings = 0
  let dives = 0
  let missed = false
  return {
    get missed() { return missed },
    get windShear() { return !!pattern.windShear },
    get regeneration() { return pattern.regeneration || 0 },
    get siphon() { return pattern.siphon || 0 },
    exhaustRecovery() { pattern.exhausted = true },
    get preview() {
      const move = pattern.next()
      const danger = move.multiplier > 1
      return { id: pattern.id, hint: pattern.hint, blood: extra, danger, clip: danger ? 'heavy' : 'slash', ...move }
    },
    receive(amount, kind, hp, maxHp, weapon) {
      if (amount <= 0) return 0
      const direct = kind === 'normal' || kind === 'crit' || kind === 'frost'
      return pattern.receive?.(amount, kind, hp, maxHp, direct ? weapon : null) ?? amount
    },
    strike(attack) {
      const { multiplier, progress } = pattern.next()
      // A killing blow before the deadline always counts. Once a deadline
      // passes, later cycles cannot rescue the objective in this encounter.
      if (hunted && !missed) {
        swings++
        switch (pattern.id) {
          case 'king': missed = swings === 6; break
          case 'wyvern': if (progress && ++dives === 2) missed = true; break
          case 'lord': missed = swings === 2 && progress > 0; break
          default: missed = swings === 1 && progress > 0
        }
      }
      pattern.advance()
      return hit(attack, multiplier)
    },
  }
}

// At wave 5: 12 + 12 + 15 = 39, the same as three ordinary attacks.
// Even with the Crown, an Emberblade starter can survive the first cycle.
function king(wave, hunted, extra, tuning) {
  let swing = 1
  let guards = 0
  let hits = 0
  return {
    id: 'king',
    hint: 'Two jabs, then a heavy cleave. Thornmail returns more damage on the third hit.',
    next() {
      const cleave = swing === 3
      const base = cleave ? 1.16 : 0.92
      return {
        guards,
        label: cleave ? 'Royal cleave' : guards ? extra.name : 'Jab',
        phase: guards ? guards + '/4 guards' : cleave ? 'Windup' : swing + '/3 swings',
        progress: guards ? guards / 4 : swing / 3,
        multiplier: guards ? base * (1 + guards * tuning.king) : base,
      }
    },
    receive(amount) {
      if (extra && ++hits === 8) guards = Math.max(0, guards - 1)
      return amount
    },
    advance() {
      if (extra && hits < 8) guards = Math.min(4, guards + 1)
      hits = 0
      swing = swing % 3 + 1
    },
  }
}

function knight(wave, hunted, extra, tuning) {
  let chain = 0
  let guarding = true
  let broken = false
  return {
    id: 'knight',
    hint: 'Guard stops 20% of weapon damage. Crits, double strikes and empowered hits break it and weaken the bash. Deal +15% after the bash.',
    next() {
      const base = !guarding ? 0.88 : broken ? 0.9 : 1.12
      const phase = !guarding ? 'Exposed' : broken ? 'Guard broken' : 'Guard up'
      const counter = chain >= 6
      return {
        label: counter ? extra.name : guarding ? 'Shield bash' : 'Blade sweep',
        phase: chain && !counter ? chain + '/6 hits' : phase,
        progress: guarding && !broken ? 1 : 0,
        multiplier: counter ? base * (1 + tuning.knight) : base,
      }
    },
    receive(amount, kind) {
      if (extra && (kind === 'normal' || kind === 'crit' || kind === 'frost')) chain++
      if (!guarding) return hit(amount, 1.15)
      if (kind === 'crit') broken = true
      if (!broken && (kind === 'normal' || kind === 'frost')) return hit(amount, 0.8)
      return amount
    },
    advance() {
      chain = 0
      guarding = !guarding
      broken = false
    },
  }
}

function troll(wave, hunted, extra, tuning) {
  // Faster builds can land 7–13 hits before the first late-game swing.
  const base = hunted ? 9 : wave >= REGION_GATES[4] ? 10 : wave >= REGION_GATES[2] ? 7 : 4
  const total = extra && !hunted ? base + 5 : base
  let plates = total
  let reform = false
  return {
    id: 'troll',
    hint: 'Every hit cracks a plate, Stonebreaker cracks two. Break all ' + total + ' to stop ' + (extra ? extra.name : 'Quake') + '. Plates regrow every two swings.',
    get regeneration() { return extra && plates && !this.exhausted ? tuning.troll : 0 },
    next() {
      if (!plates) return { label: 'Stumble', phase: 'Shattered', progress: 0, multiplier: 0.88 }
      return {
        label: this.regeneration ? extra.name : 'Quake',
        phase: plates + '/' + total + ' plates', progress: plates / total, multiplier: 1 + 0.12 * plates / total,
      }
    },
    receive(amount, kind, hp, maxHp, weapon) {
      if (!plates) return hit(amount, 1.08)
      plates = Math.max(0, plates - (weapon === 'maul' ? 2 : 1))
      return hit(amount, 0.9)
    },
    advance() {
      if (reform) plates = total
      reform = !reform
    },
  }
}

function wyvern(wave, hunted, extra, tuning) {
  let flying = true
  let grounded = false
  return {
    id: 'wyvern',
    get windShear() { return extra && flying && !grounded },
    hint: 'Frost Hammer grounds the Wyvern before it dives. Deal 15% more damage as it lands.',
    next() {
      if (!flying) return { label: 'Wing buffet', phase: 'Landing', progress: 0, multiplier: 0.82 }
      return grounded
        ? { label: 'Wing buffet', phase: 'Grounded', progress: 0, multiplier: 0.9 }
        : { label: extra ? extra.name : 'Sky dive', phase: extra ? percentLabel(tuning.wyvern) + ' resist' : 'Airborne', progress: 1, multiplier: 1.18 }
    },
    receive(amount, kind, hp, maxHp, weapon) {
      if (!flying) return hit(amount, 1.15)
      if (kind === 'frost' || weapon === 'hammer') grounded = true
      return this.windShear && (kind === 'normal' || kind === 'crit')
        ? hit(amount, 1 - tuning.wyvern) : amount
    },
    advance() {
      flying = !flying
      grounded = false
    },
  }
}

function lord(wave, hunted, extra, tuning) {
  const total = hunted ? 4 : 3
  let harvest = false
  let seals = total
  return {
    id: 'lord',
    get siphon() { return extra && !this.exhausted ? tuning.lord * seals / total : 0 },
    hint: 'Burn and reflected damage each destroy a seal per hit. Fewer seals weaken the next Soul harvest.',
    next() {
      return {
        label: harvest ? 'Soul harvest' : this.siphon ? extra.name : 'Grave touch',
        clip: harvest ? 'heavy' : 'slash',
        seals,
        phase: this.siphon && !harvest ? percentLabel(this.siphon) + ' stolen' : seals + '/' + total + ' seals',
        progress: (harvest ? 1 : 0.5) * seals / total,
        multiplier: harvest ? 0.85 + seals * 0.1 : 0.85,
      }
    },
    receive(amount, kind) {
      if (kind === 'burn' || kind === 'reflect') seals = Math.max(0, seals - 1)
      return amount
    },
    advance() {
      if (harvest) seals = total
      harvest = !harvest
    },
  }
}

function dragon(wave, hunted, extra, tuning) {
  let heat = 0
  const percent = hunted ? 8 : 4
  let move = 'breath'
  let damageTaken = 0
  let threshold = 1
  let fury = false
  return {
    id: 'dragon',
    hint: 'Deal ' + percent + '% of max HP during the inhale to weaken breath. Dawnspear counts double. The dragon skips claws ' + (extra ? 'at half HP.' : 'below one third HP.'),
    next() {
      const scale = heat ? 1 + heat * tuning.dragon : 1
      if (move === 'claw') return { label: 'Claw', phase: 'Circling', progress: 0.5, multiplier: scale }
      if (move === 'tail') return {
        label: 'Tail sweep', phase: heat ? 'Fury ' + heat + '/7' : 'Exposed', progress: 0, multiplier: 0.8 * scale,
      }
      return {
        heat,
        label: heat ? extra.name : 'Dragon breath',
        clip: 'heavy',
        phase: damageTaken >= threshold ? 'Disrupted' : heat ? 'Fury ' + heat + '/7' : fury ? 'Fury' : 'Inhaling',
        progress: Math.max(0, 1 - damageTaken / threshold),
        multiplier: (damageTaken >= threshold ? 0.87 : 1.15) * scale,
      }
    },
    receive(amount, kind, hp, maxHp, weapon) {
      if (move === 'breath') {
        threshold = Math.ceil(maxHp * percent / 100)
        damageTaken += weapon === 'spear' ? amount * 2 : amount
      }
      const damage = move === 'tail' ? hit(amount, 1.1) : amount
      if (extra && !heat && (hp - damage) * 2 <= maxHp) {
        heat = 1
        if (move === 'claw') move = 'breath'
      }
      if (heat || (hp - damage) * 3 < maxHp) fury = true
      return damage
    },
    advance() {
      if (heat) heat = Math.min(7, heat + 1)
      damageTaken = 0
      if (move === 'breath') move = 'tail'
      else if (move === 'tail' && !fury) move = 'claw'
      else move = 'breath'
    },
  }
}
