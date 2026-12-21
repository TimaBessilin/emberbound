// Attack clocks are owned by combat. We only sample the upcoming swing and the
// actual damage event. A pause, a missed frame or a change of weapon can't
// accumulate animation debt or deal an extra hit.
const clip = (v) => Math.max(0, Math.min(1, v))
export const ramp = (t, a, b) => {
  const p = clip((t - a) / (b - a))
  return p * p * (3 - 2 * p)
}
export const peak = (t, a, b, end) => ramp(t, a, b) * (1 - ramp(t, b, end))

function pose(events, side, now, until, boss, disabled) {
  const player = side === 'hero'
  const received = events.findLast((e) => e.side === side)
  const dealt = events.findLast((e) => e.side !== side && !['burn', 'reflect'].includes(e.kind))
  const pain = received ? now - received.start : Infinity
  const elapsed = dealt ? now - dealt.start : Infinity
  const heavy = boss && !player
  const lead = heavy ? 485 : 302
  const dash = heavy ? 162 : 113
  const settle = heavy ? 585 : 435
  const winding = until > 0 && until < lead && elapsed > 163 && !disabled
  const t = winding ? -until : elapsed
  const hold = heavy ? 95 : 51
  const wind = peak(t, -lead, -dash, 4)
  const reach = ramp(t, -dash, 0) * (1 - ramp(t, hold, settle))
  const cut = peak(t, -dash * 0.68, hold, settle * 0.8)
  const recoil = peak(pain, 8, 78, received?.heavy ? 395 : 277)
  const lift = peak(t, -dash, -dash * 0.49, 5)
  const recover = peak(t, hold + 52, settle * 0.57, settle)
  const knock = (received?.heavy ? 64 : received?.kind === 'crit' ? 46 : 30) * recoil
  const pierce = ['burn', 'reflect'].includes(received?.kind)
  const distance = reach * (player ? 128 : heavy ? 134 : 157)
  return {
    wind,
    reach,
    cut,
    recoil,
    lift,
    recover,
    heavy,
    t,
    flash: pain < 86,
    shift: distance - (heavy ? 22 : 13) * wind - knock * (pierce ? 0.45 : 1),
    hop: lift * (heavy ? 33 : 16) + 12 * recover + (received?.heavy ? 16 : 5) * recoil,
    tilt: 0.145 * reach - 0.108 * wind - (received?.heavy ? 0.29 : 0.17) * recoil,
    slice: -wind * 0.86 + 0.59 * cut - 0.35 * lift + 0.21 * recoil,
    step: peak(t, -dash - 20, -dash * 0.22, 78) - 0.76 * recover,
    brace: peak(pain, 0, 33, 213),
    trail: peak(t, -dash * 0.58, 8, hold + 119),
    dust: peak(t, -dash, 2, hold + 180) + peak(t, settle - 177, settle - 51, settle + 126),
    strike: dealt,
  }
}

export function sampleMotion(state, events, now, reduced) {
  const [playerDue, enemyDue] = reduced ? [] : state.clocks?.() || []
  const time = Date.now()
  const active = reduced ? [] : events
  const hero = pose(active, 'hero', now, playerDue - time, state.boss, false)
  const enemy = pose(active, 'enemy', now, enemyDue - time, state.boss, state.chest)
  // When both fighters close simultaneously, stop at crossed blades.
  const overlap = Math.max(0, (hero.shift + enemy.shift - 174) / 2)
  hero.shift -= overlap
  enemy.shift -= overlap
  return { hero, enemy }
}

// Shoulder, wrist and hammer rotate independently. The hot face comes to rest
// on the billet at (620, 392), then bounces twice before the next backswing.
export function smith(c, atlas, now, lastForge) {
  const age = now - lastForge
  const crafting = age >= 0 && age < 1220
  const t = crafting ? age : (now + 1910) % 3490
  const wind = peak(t, 0, 121, 241)
  const down = ramp(t, 126, 245) * (1 - ramp(t, 343, 972))
  const bounce = peak(t, 259, 341, 423) * 0.33 + peak(t, 436, 494, 548) * 0.08
  const turn = 2.38 * down - 0.27 * wind - bounce
  const arc = peak(t, 132, 195, 245) + 0.62 * peak(t, 392, 646, 862)
  const x = 604 + arc * 28 - 24 * down + 6 * wind
  const y = 310 + down * 35 + 4 * arc - 6 * wind - 16 * bounce
  const elbowX = 590 + arc * 17 + down * 5
  const elbowY = 345 + down * 21
  c.save()
  c.lineCap = 'round'
  c.lineJoin = 'round'
  for (const [width, color] of [
    [26, '#190f16'],
    [16, '#d67841'],
    [10, '#ffb96d'],
  ]) {
    c.strokeStyle = color
    c.lineWidth = width
    c.beginPath()
    c.moveTo(580, 356)
    c.lineTo(elbowX, elbowY)
    c.lineTo(x, y)
    c.stroke()
  }
  c.translate(x, y)
  c.rotate(turn)
  c.fillStyle = '#140e11'
  c.fillRect(-9, -29, 15, 39)
  c.fillStyle = '#6e391d'
  c.fillRect(-5, -28, 7, 35)
  c.drawImage(atlas.smithHammer, -46, -73)
  c.fillStyle = '#190c12'
  c.fillRect(-14, -9, 27, 20)
  c.fillStyle = '#794025'
  c.fillRect(-9, -6, 17, 14)
  c.fillStyle = '#c3794a'
  c.fillRect(-8, -4, 8, 4)
  c.restore()
  return { contact: t - 245, crafting }
}
