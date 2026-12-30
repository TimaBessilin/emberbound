import { warriorFX } from './warrior-fx.js'
import { rogueFX } from './rogue-fx.js'
import { deathFX } from './death-fx.js'

const painters = { warrior: warriorFX, rogue: rogueFX, deathknight: deathFX }

export function connectSkills(scene, classes, attack, enemy) {
  classes.on('abilityActivated', (_, id) => scene.skill(id, 'cast', 0, enemy.encounterId))
  classes.on('skillEffect', (id, phase, amount) => scene.skill(id, phase, amount, enemy.encounterId))
  classes.on('effectsReset', scene.resetSkills)
  attack.on('deathGrip', (amount) => scene.skill('dk_s3l', 'heal', amount, enemy.encounterId))
}

// Combat owns all charges, durations and damage. Remember only the most recent
// cue per gesture (per skeleton for volleys), never schedule a future impact.
export function createSkillEffects() {
  const cues = new Map()
  const cuts = []
  function reset() {
    cues.clear()
    cuts.length = 0
  }
  function cue(id, phase, value, encounter, at = performance.now()) {
    const event = { at, encounter, value }
    const slot = phase === 'rise' || phase === 'volley' ? value : ''
    cues.set(id + ':' + phase + slot, event)
    if (id === 'rogue_s2l' && phase === 'strike') {
      cuts.unshift(event)
      if (cuts.length > 3) cuts.pop()
    }
  }

  // The same two planes follow the current poses, including during a retreat.
  function sample(now, skills, encounter, reduced = false, until = Infinity) {
    const owner = skills?.selectedClass
    if (!owner) return null
    const layers = []
    const add = (id, t, props = {}, alpha = 1) => layers.push({ id, t, alpha, ...props })
    const elapsed = (event, target = false) =>
      !event || reduced || (target && event.encounter !== encounter) ? Infinity : Math.max(0, now - event.at)
    const age = (id, phase = 'cast', target = false) => elapsed(cues.get(id + ':' + phase), target)
    const value = (id, phase) => cues.get(id + ':' + phase)?.value || 0
    const strike = (id) => age(id, 'strike', true)
    const active = (id) => skills.isSkillActive(id)
    const charges = (id) => skills.getChargesFor(id)
    // Hold a skill in the middle of its open pose until the real buff expires.
    const clock = reduced ? 0 : now
    const opened = (id) => Math.min(350 + age(id) * 1.8, 1330 + Math.sin(clock * 0.004) * 260)
    let lift = Infinity,
      trail = Infinity,
      revive = Infinity
    function guard(id, phase) {
      const hit = age(id, phase)
      const on = active(id)
      if (on || hit < 360) add(id, on ? opened(id) : 2050 + hit, { hit, guard: true }, hit < 320 ? 1 : 0.62)
    }

    if (owner === 'warrior') {
      const rally = age('warrior_s3c', 'rally')
      const cry = age('warrior_s2l')
      lift = Math.min(rally, cry)
      if (rally < 1350) add('warrior_s3c', 310 + rally * 1.6, { healed: value('warrior_s3c', 'rally') > 0 })
      if (!reduced && active('warrior_s3l'))
        add('warrior_s3l', opened('warrior_s3l'), { hit: strike('warrior_s3l') }, 0.83)
      if (!reduced && active('warrior_s2l') && (cry < 1200 || strike('warrior_s2l') < 210))
        add('warrior_s2l', Math.min(320 + cry * 1.6, 2210), { hit: strike('warrior_s2l') }, 0.82)
      const bash = strike('warrior_s2r')
      if (bash > 250 || age('warrior_base', 'block') < 320) guard('warrior_base', 'block')
      const block = age('warrior_s3r', 'block')
      if (block < 800) add('warrior_s3r', 800 + block * 1.5, { guard: true, hit: block })
      else if (!reduced && !active('warrior_base') && charges('warrior_s3r') && until >= 0 && until < 360)
        add('warrior_s3r', 799 - until * 1.28, { guard: true, hit: Infinity })
      if (bash < 345) add('warrior_s2r', 800 + bash, { hit: bash })
      const rage = skills.getResource().value,
        hit = age('warrior_passive', 'counter', true)
      if (rage || hit < 530) add('warrior_passive', 1000, { rage, hit })
    } else if (owner === 'rogue') {
      const dodge = age('rogue_passive', 'dodge'),
        counter = age('rogue_passive', 'counter', true)
      trail = Math.min(strike('rogue_base'), dodge)
      if (!reduced && active('rogue_s2l'))
        add('rogue_s2l', opened('rogue_s2l'), { cuts: cuts.map((event) => elapsed(event, true)) }, 0.74)
      guard('rogue_s3l', 'absorb')
      for (const id of ['rogue_s2r', 'rogue_base']) {
        const hit = strike(id),
          left = charges(id)
        if (left || hit < 540)
          add(id, left ? opened(id) : 1700 + hit, { hit, charges: left, remaining: value(id, 'strike') })
      }
      if (dodge < 810 || counter < 700) add('rogue_passive', 1000, { dodge, hit: counter })
      const reap = strike('rogue_s3r')
      if (reap < 940) add('rogue_s3r', 800 + reap * 1.6)
      // The returning knife belongs to the hero and may finish after a kill.
      const restore = age('rogue_s3c', 'restore')
      if (restore < 870) add('rogue_s3c', 800 + restore * 2)
    } else if (owner === 'deathknight') {
      const summon = age('dk_base', 'summon')
      const drain = age('dk_s2l', 'drain', true)
      const heal = age('dk_s3l', 'heal')
      revive = age('deathknight_passive', 'revive')
      lift = Math.min(summon, drain, age('dk_s3c'))
      if (active('dk_s3c')) add('dk_s3c', opened('dk_s3c'), { hit: strike('dk_s3c') })
      if (skills.skeletons) {
        const slots = Array.from({ length: skills.skeletons }, (_, i) => {
          const rise = age('dk_base', 'rise' + i)
          const plain = age('dk_base', 'volley' + i, true)
          const plague = age('dk_s3r', 'volley' + i, true)
          const shot = Math.min(plain, plague)
          return { rise, attack: shot < rise ? shot : Infinity, venom: plague < plain }
        })
        add(active('dk_s3r') ? 'dk_s3r' : 'dk_base', clock, {
          slots,
          summon,
          paid: value('dk_base', 'summon') > 0,
          aura: age('dk_s3r'),
        })
      }
      guard('dk_s2r', 'absorb')
      if (drain < 920) add('dk_s2l', 790 + drain * 1.75)
      if (heal < 820) add('dk_s3l', 790 + heal * 2)
      if (revive < 1310) add('deathknight_passive', 640 + revive * 1.45)
    }
    return { owner, layers, lift, trail, revive }
  }
  return { cue, reset, sample }
}

export function paintEffects(c, frame, coords, back) {
  const paint = painters[frame.owner]
  for (const layer of frame.layers) {
    c.globalAlpha = layer.alpha * (layer.guard && layer.hit > 315 && coords.hx > 73 ? 0.45 : 1)
    paint(c, { ...layer, ...coords, back })
  }
  c.globalAlpha = 1
}

// One reusable, low-resolution pixel buffer, composited around the real actors.
export function createSkillPainter() {
  let brush
  return function paint(c, frame, hero, foe, back) {
    if (!frame?.layers.length) return
    if (!brush) {
      const canvas = document.createElement('canvas')
      canvas.width = 248
      canvas.height = 112
      brush = canvas.getContext('2d')
      brush.translate(24, 0)
    }
    brush.clearRect(-24, 0, 248, 112)
    paintEffects(
      brush,
      frame,
      {
        hx: 64 + Math.round(hero.shift / 5),
        hy: 88 - Math.round(hero.hop / 5),
        ex: 135 - Math.round(foe.shift / 5),
        ey: 88 - Math.round((foe.hop || 0) / 5),
      },
      back
    )
    c.save()
    c.imageSmoothingEnabled = false
    c.drawImage(brush.canvas, 624, 162, 1240, 560)
    c.restore()
  }
}
