import { combatPose } from '../knights/timing.js'
import { peak, ramp } from '../motion.js'

// Ordinary enemies and isolated animation previews have no combat script.
export function nextSwing(boss, count) {
  return !!boss === (count % 2 === 0) ? 'heavy' : 'slash'
}
export function newEncounter(boss, start) {
  return { boss, start, swings: 0, last: null, hurt: null, recovered: -Infinity }
}
export function contact(encounter, start, interval, move) {
  const clip = move?.clip ?? nextSwing(encounter.boss, encounter.swings)
  encounter.swings++
  encounter.last = { start, interval, clip, move }
}
export function foePose(encounter, now, clock = {}, reduced = false) {
  const { boss, last, hurt, swings, start } = encounter
  const pain = !reduced && hurt ? Math.max(0, now - hurt.start) : Infinity
  // Idle cycles are relative to the entrance. Attack and hit events always
  // use the same monotonic timestamps as the combat loop.
  const pose = combatPose({
    now: now - start,
    interval: clock.interval,
    until: clock.until,
    next: clock.move?.clip ?? nextSwing(boss, swings),
    last: last && { ...last, start: last.start - start },
    hurt: hurt && { start: hurt.start - start },
    reduced,
  })
  const contactDistance = boss ? 78 : 135
  const advance = (pose.advance * contactDistance) / (pose.clip === 'heavy' ? 125 : 121)
  const recoil = pose.clip === 'hurt' ? peak(pain, 0, 88, 310) : 0
  const light = ['burn', 'spirit', 'reflect', 'drain'].includes(hurt?.kind)
  const dive = !reduced && clock.move?.id === 'wyvern' && clock.move.danger
  const lift = dive ? 68 * ramp(now - (last?.start ?? start), 80, 460) * ramp(clock.until, 0, 340) : 0
  return {
    ...pose,
    shift: advance - recoil * (light ? 9 : boss ? 19 : 26),
    hop: lift + recoil * (boss ? 3 : 8),
    dust: advance > 55 ? 0.75 : 0,
    flash: pain < 84,
  }
}

// Let the blades meet, but leave space for both torsos on simultaneous strikes.
export function crossing(hero, foe, boss) {
  const excess = Math.max(0, hero + foe - (boss ? 145 : 177))
  return [hero - excess / 2, foe - excess / 2]
}
