// Scenery and the campaign endpoint are independent of equipment drops and
// the HP curve. Moving an island must not multiply every late boss's health.
export const REGION_GATES = Object.freeze([1, 90, 220, 420, 650])
export const LAST_WAVE = 900
export const REKINDLE_WAVE = 330

export const BALANCE = Object.freeze({
  // Three unarmed swings to see the first scrap. An Emberblade can then
  // finish most of the first field with a strike and the ember it leaves.
  ENEMY_HP_BASE: 15,
  ENEMY_HP_EXP: 1.017,
  ENEMY_ATK_BASE: 4,
  ENEMY_ATK_EXP: 1.009,
  CURVE_BREAK: 140,
  LATE_HP_POWER: 3.8,
  LATE_ATK_POWER: 1.9,
  HAMMER_SLOW: 0.4,
  BOSS_SLOW_RESIST: 0.75,
  BOSS_LEECH_LIMIT: 0.11,
  HAMMER_RECOVERY_MS: 25,

  // The first boss pays for the first upgrade. Investing only in the forge unlocks
  // B on wave 15, A on wave 45 and S on wave 105.
  ESSENCE_PER_BOSS_BY_ZONE_RANK: [2, 3, 4, 5, 6],
  FORGE_LEVEL_COST_BASE: 2,
  FORGE_LEVEL_COST_EXP: 1.07,

  // Weights are normalized over unlocked tiers. Each tier from B to S enters at
  // roughly 6–8% so its unlock can matter in the next few bags of scrap.
  FORGE_TIER_WEIGHTS: {
    D: { base: 100, growth: 0.83, min: 1 },
    C: { base: 18, growth: 1.025, min: 1 },
    B: { base: 4, growth: 1.085, min: 4 },
    A: { base: 0.8, growth: 1.145, min: 10 },
    S: { base: 0.09, growth: 1.21, min: 20 },
  },
  FORGE_PITY_LIMIT: 6, // after five D items the sixth roll excludes D
})

// Enemy growth is exponential through wave 140. Once rewards reach
// S tier, switch to a power curve with the same initial value
// and slope so a stat point stays useful for longer.
function growth(wave, start, rate, power) {
  const early = rate ** Math.max(0, Math.min(wave, BALANCE.CURVE_BREAK) - start)
  const late = Math.max(0, wave - BALANCE.CURVE_BREAK)
  return early * (1 + late * Math.log(rate) / power) ** power
}

function stats(wave, start, hp, attack) {
  return {
    hp: Math.round(hp * growth(wave, start, BALANCE.ENEMY_HP_EXP, BALANCE.LATE_HP_POWER)),
    atk: Math.round(attack * growth(wave, start, BALANCE.ENEMY_ATK_EXP, BALANCE.LATE_ATK_POWER)),
  }
}

export function enemyStats(wave) {
  return stats(wave, 1, BALANCE.ENEMY_HP_BASE, BALANCE.ENEMY_ATK_BASE)
}

// The first king allows five Emberblade swings, even with the Crown's
// reduced health. Ramp pressure as players fill slots, then track the world
// curve after wave 70. Round only once to avoid attack spikes.
export function bossStats(wave) {
  const distance = Math.max(0, wave - 5)
  const ramp = Math.min(1, distance / 65)
  // Leave room for telegraphed heavy attacks in the last two regions.
  // Apply before rounding so the curve never steps backwards.
  const late = Math.max(0, Math.min(1, (wave - REGION_GATES[3]) / (LAST_WAVE - REGION_GATES[3])))
  return stats(wave, 5, 90 * (1 + 1.3 * ramp), 13 * (1 + ramp) * (1 - 0.09 * late))
}
