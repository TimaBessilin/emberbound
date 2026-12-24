import { gameManager as game } from '../core/gameManager.js'
import { journey } from '../core/saveManager.js'
import { ENCHANT_COST, ENCHANTMENTS } from '../items/enchantmentData.js'
import { equipmentManager as gear } from '../items/equipmentManager.js'
import { itemBox } from '../items/itemBox.js'
import { classManager, CLASS_DEFS } from '../core/classManager.js'
import { ARMOR_SLOTS, CLASS_ARMOR_TYPE, TIER_ORDER } from '../items/itemData.js'
import { knight } from '../scene/sprites.js'
import { makeAtlas } from '../scene/atlas.js'
import { sampleMotion } from '../scene/motion.js'
import { icon } from './pixels.js'

const slots = {
  coat: 'Mantle',
  helmet: 'Helm',
  leftHand: 'Weapon',
  bodyArmor: 'Armor',
  rightHand: 'Shield',
  ring: 'Ring',
  bag: 'Bag',
  boots: 'Boots',
}
const stats = { weapon: 'attack', armor: 'defense', bag: 'scrap limit', ring: 'HP/s' }
const bonuses = { heavy: '+15 defense', light: '+20 attack', death: '+30 HP' }
const escape = (s) => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;')

function slotButton([id, label]) {
  const item = gear.getSlot(id)
  const stash = itemBox.getAll().filter((i) => i.type === id).length
  const tier = TIER_ORDER.includes(item?.tier) ? item.tier : ''
  const name = item?.name || 'Empty ' + label.toLowerCase()
  const stat = item ? '+' + item.value + ' ' + stats[item.statKey] : ''
  const details = [stat, stash ? stash + ' stashed' : ''].filter(Boolean).join(', ') || 'Select a recipe'
  const info = [label, name, details, item?.armorType].filter(Boolean).join(', ')
  return `<button class="ward-slot ${item ? 'worn' : 'vacant'}" data-do="slot:${id}"
    aria-label="${escape(info)}" data-name="${escape(name)}" data-info="${escape(details)}">
    ${icon(item?.unique || id, 29)}
    <span>${label}</span>
    ${item ? `<b class="rank t${tier}">${tier}</b><b class="ward-value">+${item.value}</b>` : ''}
    ${stash ? '<i class="ward-spare" aria-hidden="true"></i>' : ''}
  </button>`
}

const setTypes = Object.values(CLASS_ARMOR_TYPE)
const setName = (type) => type[0].toUpperCase() + type.slice(1)
let pinnedSet = null
export function selectSet(type) {
  if (setTypes.includes(type)) pinnedSet = type
}

export function viewedSet() {
  return (
    pinnedSet ||
    setTypes.reduce((best, type) => (gear.countArmorType(type) > gear.countArmorType(best) ? type : best))
  )
}

export function missingArmor(loadout, type) {
  return ARMOR_SLOTS.filter((slot) => loadout.getSlot(slot)?.armorType !== type)
    .map((slot) => slots[slot])
    .join(', ')
}

function setProgress() {
  const type = viewedSet()
  const count = gear.countArmorType(type)
  const picks = setTypes
    .map(
      (id) => `<button data-do="set:${id}" aria-pressed="${id === type}">
    ${setName(id)} <b>${gear.countArmorType(id)}/4</b></button>`
    )
    .join('')
  const parts = ARMOR_SLOTS.map((slot) => {
    const worn = gear.getSlot(slot)
    const fits = worn?.armorType === type
    const spare = !fits && itemBox.getAll().some((i) => i.type === slot && i.armorType === type)
    const status = fits ? 'Worn' : worn ? 'Replace' : 'Empty'
    const next = spare ? 'Compare in Stash' : 'View slot'
    return `<button class="${fits ? 'match' : ''}" data-do="part:${slot}"
      aria-label="${setName(type)} ${slots[slot]}, ${status}. ${next}">
      ${icon(slot, 21)}<span>${slots[slot]}</span>
      <small>${fits ? '✓ ' : ''}${status}${spare ? icon('stash', 14) : ''}</small></button>`
  }).join('')
  return `<section class="ward-set" aria-label="Armor sets">
    <div class="set-picks">${picks}</div>
    <div class="set-slots">${parts}</div>
    <div class="ward-bonus" aria-live="polite">${setName(type)} set <b>${bonuses[type]}</b> ${count === 4 ? 'active' : 'at 4 pieces'}</div>
  </section>`
}

export function gearView() {
  const count = Object.keys(slots).filter((id) => gear.getSlot(id)).length
  const title = CLASS_DEFS[classManager.selectedClass]?.name || 'Knight'
  return `<section class="wardrobe" aria-label="Equipped gear">
    <div class="row"><h2>Equipment</h2><span>${count}/8 equipped</span></div>
    <div class="ward-rack">
      ${Object.entries(slots).map(slotButton).join('')}
      <div class="ward-portrait">
        <canvas width="392" height="456" aria-hidden="true"></canvas>
        <div class="ward-caption">
          <b>${title}</b><span>+${gear.attackBonus} ATK &nbsp; +${gear.defenseBonus} DEF</span>
        </div>
      </div>
    </div>
    ${setProgress()}
  </section>`
}

// A split-tail standard sewn in the colors of the active class.
function standard(c, heroClass) {
  const [shade, cloth, trim] = {
    warrior: ['#462333', '#8e3430', '#f2934f'],
    rogue: ['#12373f', '#186261', '#89d5b0'],
    deathknight: ['#312344', '#532f6f', '#d89df9'],
    knight: ['#1a304a', '#25496a', '#6492a1'],
  }[heroClass || 'knight']
  const box = (fill, ...coords) => {
    c.fillStyle = fill
    c.fillRect(...coords)
  }
  c.save()
  c.scale(4, 4)
  box('#070e1c', 9, 7, 80, 5)
  box('#946140', 9, 7, 80, 3)
  box('#eab974', 9, 7, 80, 1)
  for (const x of [7, 87]) {
    box('#572f2b', x, 5, 4, 8)
    box('#bb7240', x - 1, 6, 6, 5)
    box('#ffdd95', x, 5, 4, 3)
  }
  for (let x = 19; x < 79; x++) {
    const d = Math.min(x - 19, 78 - x)
    const tail = 87 + Math.floor(Math.min(d, 30 - d) * 0.85)
    const fold = d === 3 || d === 9 || d === 15
    const top = d < 8 || (d > 12 && d < 19) || d > 25 ? 5 : 11
    box(d < 5 || fold ? shade : cloth, x, top, 1, tail - top)
    box(shade, x, tail - 6, 1, 7)
    box(trim, x, tail - 3, 1, 2)
    box('#0a1625', x, tail, 1, 1)
    if (d === 1 || d === 6) box(trim, x, 12, 1, tail - 15)
    if (top === 5) box(trim, x, 5, 1, 2)
  }
  // A hammered eight-point sun hangs over the visor.
  for (let i = -10; i <= 10; i++) {
    const h = Math.floor(10 / (1 + Math.abs(i)))
    box('#d18b49', 49 + i, 24 - h, 1, h * 2 + 1)
  }
  box('#ffe193', 48, 22, 3, 5)
  box('#ffe193', 47, 23, 5, 3)
  for (const x of [34, 64]) box(trim, x, 24, 2, 2)
  // Stepped stone plinth, iron lip and inset brass studs.
  box('#080e19', 11, 101, 76, 8)
  box('#080e19', 16, 97, 66, 13)
  box('#34425a', 13, 102, 72, 5)
  box('#617188', 13, 102, 72, 1)
  box('#4b5a70', 17, 97, 64, 5)
  box('#95a0af', 19, 96, 60, 2)
  box('#161e31', 25, 97, 46, 2)
  for (const x of [15, 80]) box('#d79651', x, 103, 3, 3)
  c.restore()
}

let atlasReady
function atlas() {
  if (!atlasReady) {
    const image = new Image()
    image.src = new URL('../../assets/emberbound.png', import.meta.url).href
    atlasReady = image.decode().then(() => makeAtlas(image))
  }
  return atlasReady
}

// The main panel renders on combat ticks. Attach just one preview per canvas,
// and retire its animation automatically as soon as the tab is replaced.
export function drawLoadout() {
  const rack = document.querySelector('#work .ward-rack')
  if (!rack || rack.dataset.ready) return
  rack.dataset.ready = 'true'
  const canvas = rack.querySelector('canvas')
  const caption = rack.querySelector('.ward-caption')
  const [title, detail] = caption.children
  const defaults = [title.textContent, detail.textContent]
  function preview() {
    const slot = rack.querySelector('.ward-slot:hover') || rack.querySelector('.ward-slot:focus')
    title.textContent = slot?.dataset.name ?? defaults[0]
    detail.textContent = slot?.dataset.info ?? defaults[1]
  }
  for (const slot of rack.querySelectorAll('.ward-slot')) {
    for (const event of ['pointerenter', 'pointerleave', 'focus', 'blur']) {
      slot.addEventListener(event, preview)
    }
  }
  preview()
  atlas().then((parts) => {
    if (!canvas.isConnected) return
    const c = canvas.getContext('2d')
    const state = { gear: gear._slots, heroClass: classManager.selectedClass }
    const pose = sampleMotion(state, [], 0, true).hero
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    const banner = document.createElement('canvas')
    banner.width = canvas.width
    banner.height = canvas.height
    standard(banner.getContext('2d'), state.heroClass)
    function draw(t) {
      if (!canvas.isConnected) return
      c.clearRect(0, 0, canvas.width, canvas.height)
      c.drawImage(banner, 0, 0)
      c.save()
      c.translate(196, 388)
      c.scale(1.1, 1.1)
      c.translate(-1088, -604)
      knight(c, parts, state, pose, t)
      c.restore()
      if (!reduced.matches) setTimeout(() => requestAnimationFrame(draw), 82)
    }
    draw(0)
  })
}

function slotSet(type) {
  if (!Object.hasOwn(bonuses, type)) return ''
  const count = gear.countArmorType(type)
  const ticks = ARMOR_SLOTS.map((slot) => {
    const fitted = gear.getSlot(slot)?.armorType === type
    return `<i class="${fitted ? 'lit' : ''}">${icon(slot, 20)}</i>`
  }).join('')
  return `<div class="piece-set">
    <div><b>${type[0].toUpperCase() + type.slice(1)} set</b>
      <span class="ward-pips" aria-hidden="true">${ticks}</span>${count}/4</div>
    <span class="${count === 4 ? 'piece-active' : ''}">${bonuses[type]} ${count === 4 ? 'active' : 'at 4 pieces'}</span>
    ${count === 4 ? '' : '<small>Missing ' + missingArmor(gear, type) + '</small>'}
  </div>`
}

function slotPortrait(slot, item) {
  if (!item) return `<div class="piece-main vacant">${icon(slot, 52)}<h3>Empty slot</h3></div>`
  const enchant = ENCHANTMENTS[item.enchantment?.id]
  const tier = TIER_ORDER.includes(item.tier) ? item.tier : ''
  const current = enchant
    ? `<div class="piece-effect">${icon(enchant.icon, 18)}
    <b>${enchant.label}</b> ${
      enchant.id === 'vital' ? '+5 HP/s' : (enchant.id === 'razor' ? '+15%' : '+20%') + ' included'
    }</div>`
    : ''
  return `<div class="piece-main">
    ${icon(item.unique || slot, 58)}
    <div><h3>${escape(item.name)}</h3>
    <div class="piece-stat"><b>+${item.value}</b> ${stats[item.statKey]}</div></div>
    <span class="piece-rank rank t${tier}"><span class="sr-only">Tier </span>${tier}</span>
  </div>
  ${item.description ? '<div class="piece-trait">' + escape(item.description) + '</div>' : ''}
  ${current}${slotSet(item.armorType)}`
}

function slotEnchant(item) {
  const locked = game.forgeLevel < 10
  const missing = ENCHANT_COST - game.scraps
  const reason = locked ? 'Unlocks at forge level 10' : missing > 0 ? 'Need ' + missing + ' more scrap' : ''
  const warning = item.enchantment ? '<b>Replaces the current effect.</b> ' : ''
  return `<div class="piece-enchant">
    <div><h3>Enchant</h3>${reason ? '<span>' + reason + '</span>' : ''}</div>
    <span>${warning}Random roll gives +15% or +20% to the base stat, or +5 HP/s.</span>
    <button class="sub" data-do="enchant" ${locked || missing > 0 ? 'disabled' : ''}>
      ${item.enchantment ? 'Reroll' : 'Roll'} ${icon('scrap', 18)}${ENCHANT_COST}<span class="sr-only"> scrap</span>
    </button>
  </div>`
}

export function slotView(slot) {
  const item = gear.getSlot(slot)
  const spares = itemBox.getAll().filter((i) => i.type === slot).length
  return `<section class="piece">
    ${slotPortrait(slot, item)}
    <div class="piece-actions">
      ${spares ? `<button data-do="alternatives" class="sub">${icon('stash', 22)} Compare (${spares})</button>` : ''}
      <button data-do="pattern:${slot}" class="text" ${journey.lesson < 2 ? 'disabled' : ''}>
        <span>Select recipe <small>Forge cost ${icon('scrap', 15)} 5<span class="sr-only"> scrap</span></small></span> ›
      </button>
    </div>
    ${journey.lesson < 2 ? '<p>Finish both starter pieces first.</p>' : ''}
    ${item ? slotEnchant(item) : ''}
  </section>`
}
