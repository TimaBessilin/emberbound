export const BALANCE = Object.freeze({
  // Three unarmed swings to see the first scrap. An Emberblade can then
  // finish most of the first field with a strike and the ember it leaves.
  ENEMY_HP_BASE: 15,
  ENEMY_HP_EXP: 1.017,
  ENEMY_ATK_BASE: 4,
  ENEMY_ATK_EXP: 1.009,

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

// The first king allows five Emberblade swings, even with the Crown's
// reduced health. Ramp pressure as players fill slots, then track the world
// curve after wave 70. Round only once to avoid attack spikes.
export function bossStats(wave) {
  const distance = Math.max(0, wave - 5)
  const ramp = Math.min(1, distance / 65)
  return {
    hp: Math.round(90 * (1 + 1.3 * ramp) * BALANCE.ENEMY_HP_EXP ** distance),
    atk: Math.round(13 * (1 + ramp) * BALANCE.ENEMY_ATK_EXP ** distance),
  }
}
