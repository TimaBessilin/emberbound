import { gameManager as game } from '../core/gameManager.js'
import { journey } from '../core/saveManager.js'
import { ENCHANT_COST, ENCHANTMENTS } from '../items/enchantmentData.js'
import { equipmentManager as gear } from '../items/equipmentManager.js'
import { presets } from '../items/presets.js'
import { classManager, CLASS_DEFS } from '../core/classManager.js'
import { ARMOR_SLOTS, CLASS_ARMOR_TYPE, TIER_ORDER, UNIQUE_ITEMS } from '../items/itemData.js'
import { paintKnight } from '../scene/knights/roster.js'
import { rest } from '../scene/knights/timing.js'
import { icon } from './pixels.js'
import { runeLabel } from '../items/runes.js'
import { recipeCost } from '../items/forgeService.js'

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

const units = { weapon: 'ATK', armor: 'DEF', ring: 'HP/s', bag: 'scrap' }
// The corner symbols keep the shapes and colors of the full enchantment seals
// at 14px. Percentage rolls are already included in item.value.
const seals = {
  razor: {
    amount: '15%',
    mark: '<path fill="#ff852e" d="M1 10h2V8h2V6h2V4h2V2h3v3h-2v2H8v2H6v2H4v2H1zM8 12v-2h2V8h2v2h-1v2z"/><path fill="#fff2af" d="M3 10h2V8h2V6h2V4h2v2H9v2H7v2H5v2H3z"/>',
  },
  reinforced: {
    amount: '20%',
    mark: '<path fill="#75caff" d="M1 2h4V1h4v1h4v7h-2v2H9v2H5v-2H3V9H1z"/><path fill="#24569b" d="M3 4h3V3h2v1h3v4H9v2H8v1H6v-1H5V8H3z"/><path fill="#dcfaff" d="M2 2h3V1h4v2H5v1H2zM6 5h2v4H6z"/>',
  },
  vital: {
    amount: '+5/s',
    mark: '<path fill="#ff6489" d="M1 4h2V2h3v2h2V2h3v2h2v4h-2v2H9v2H8v1H6v-1H5v-2H3V8H1z"/><path fill="#ffdfda" d="M3 4h2v2H3z"/><path fill="#bd275d" d="M11 6h2v2h-2v2H9v2H7v-2h2V8h2z"/>',
  },
}
const openSocket = `<svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" shape-rendering="crispEdges">
  <path fill="#7187a1" d="M6 0h4v2h2v2h2v2h2v4h-2v2h-2v2h-2v2H6v-2H4v-2H2v-2H0V6h2V4h2V2h2z"/>
  <path fill="#0a1424" d="M6 2h4v2h2v2h2v4h-2v2h-2v2H6v-2H4v-2H2V6h2V4h2z"/>
  <path fill="#a1b5cb" d="M7 5h2v2h2v2H9v2H7V9H5V7h2z"/>
</svg>`
function enchantMark(effect) {
  if (!effect) return `<span class="ward-enchant open" aria-hidden="true">${openSocket}</span>`
  const seal = seals[effect.id]
  return `<span class="ward-enchant ${effect.id}" aria-hidden="true">
    <svg viewBox="0 0 14 14" width="14" height="14" shape-rendering="crispEdges">${seal.mark}</svg>
    ${seal.amount}</span>`
}

const escape = (s) => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;')

function enchantmentOf(item) {
  const id = item?.enchantment?.id
  return Object.hasOwn(ENCHANTMENTS, id) ? ENCHANTMENTS[id] : null
}

function slotButton([id, label], inventory) {
  const item = gear.getSlot(id)
  const stash = inventory.filter((i) => i.type === id).length
  const tier = TIER_ORDER.includes(item?.tier) ? item.tier : ''
  const name = item?.name || 'Empty ' + label.toLowerCase()
  const stat = item ? '+' + item.value + ' ' + stats[item.statKey] : ''
  const effect = enchantmentOf(item)
  const enchant = effect && (effect.id === 'vital' ? '+5 HP/s' : seals[effect.id].amount + ' included')
  const stored = stash ? stash + ' stashed' : ''
  const details = [stat, enchant || stored].filter(Boolean).join(', ') || 'Select a recipe'
  const socket = effect ? effect.label + ' ' + enchant : item && 'Empty enchantment slot'
  const info = [label, name, tier && 'Tier ' + tier, item?.armorType, stat, socket, stored]
    .filter(Boolean).join(', ')
  const face = item
    ? `<span class="ward-art${effect ? ' enchanted' : ''}">${icon(item, 44)}
        <span class="ward-tier"><b>${tier}</b></span>${enchantMark(effect)}
        <span class="ward-label">${label}</span>
      </span>
      <span class="ward-value"><b>+${item.value}</b> ${units[item.statKey]}</span>`
    : `${icon(id, 29)}<span>${label}</span>`
  return `<button class="ward-slot ${item ? 'worn rank t' + tier : 'vacant'}" data-do="slot:${id}"
    aria-label="${escape(info)}" data-name="${escape(name)}" data-info="${escape(details)}">
    ${face}
    ${stash ? '<i class="ward-spare" aria-hidden="true"></i>' : ''}
  </button>`
}

const setTypes = Object.values(CLASS_ARMOR_TYPE)
const setName = (type) => type[0].toUpperCase() + type.slice(1)
let pinnedSet = null
export function selectSet(type) {
  if (type === null || setTypes.includes(type)) pinnedSet = type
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

function setProgress(inventory) {
  const type = viewedSet()
  const picks = setTypes
    .map(
      (id) => `<button data-do="set:${id}" aria-pressed="${id === type}">
    ${setName(id)} <b>${gear.countArmorType(id)}/4</b></button>`
    )
    .join('')
  const parts = ARMOR_SLOTS.map((slot) => {
    const worn = gear.getSlot(slot)
    const fits = worn?.armorType === type
    const spare = !fits && inventory.find((i) => i.type === slot && i.armorType === type)
    const status = fits ? 'Worn' : worn ? 'Replace' : 'Empty'
    const next = spare ? 'Compare in Stash' : 'View slot'
    return `<button class="${fits ? 'match' : ''}" data-do="part:${slot}"
      aria-label="${setName(type)} ${slots[slot]}, ${status}. ${next}">
      ${icon(fits ? worn : spare || { type: slot, armorType: type }, 21)}<span>${slots[slot]}</span>
      <small>${fits ? '✓ ' : ''}${status}${spare ? icon('stash', 14) : ''}</small></button>`
  }).join('')
  return `<section class="ward-set" aria-label="Armor sets">
    <div class="set-picks">${picks}</div>
    <div class="set-slots">${parts}</div>
  </section>`
}

export function gearView(inventory = presets.spares()) {
  const active = presets.active
  const link = `<button data-do="preset:open" class="kit-link">${active === null ? 'Presets' : 'Preset ' + (active + 1)} ›</button>`
  const title = CLASS_DEFS[classManager.selectedClass]?.name || 'Knight'
  return `<section class="wardrobe" aria-label="Equipped gear">
    <div class="row"><h2>Equipment</h2>${link}</div>
    <div class="ward-rack">
      ${Object.entries(slots).map(slot => slotButton(slot, inventory)).join('')}
      <div class="ward-portrait">
        <canvas width="392" height="456" aria-hidden="true"></canvas>
        <div class="ward-caption">
          <b>${title}</b><span>+${gear.attackBonus} ATK &nbsp; +${gear.defenseBonus} DEF</span>
        </div>
      </div>
    </div>
    ${setProgress(inventory)}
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
  animateLoadout(canvas, classManager.selectedClass, gear._slots)
}

export function animateLoadout(canvas, id, slots) {
  const c = canvas.getContext('2d')
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
  const banner = document.createElement('canvas')
  banner.width = canvas.width
  banner.height = canvas.height
  standard(banner.getContext('2d'), id)
  function draw(t) {
    if (!canvas.isConnected) return
    const stage = canvas.closest('.swap-stage')
    if (stage && !stage.closest('dialog[open]') && t !== undefined) {
      delete stage.dataset.ready
      return
    }
    c.clearRect(0, 0, canvas.width, canvas.height)
    c.drawImage(banner, 0, 0)
    paintKnight(c, id, slots, rest(reduced.matches ? 0 : t ?? performance.now()), 176, 388, 6)
    if (!reduced.matches) setTimeout(() => requestAnimationFrame(draw), 82)
  }
  draw()
}

function slotSet(type) {
  if (!setTypes.includes(type)) return ''
  const count = gear.countArmorType(type)
  const ticks = ARMOR_SLOTS.map((slot) => {
    const worn = gear.getSlot(slot)
    const fitted = worn?.armorType === type
    return `<i class="${fitted ? 'lit' : ''}">${icon(fitted ? worn : { type: slot, armorType: type }, 20)}</i>`
  }).join('')
  return `<div class="piece-set">
    <div><b>${type[0].toUpperCase() + type.slice(1)} set</b>
      <span class="ward-pips" aria-hidden="true">${ticks}</span>${count}/4</div>
    ${count === 4 ? '' : '<small>Missing ' + missingArmor(gear, type) + '</small>'}
  </div>`
}

function slotPortrait(slot, item) {
  if (!item) return `<div class="piece-main vacant">${icon(slot, 52)}<h3>Empty slot</h3></div>`
  const enchant = enchantmentOf(item)
  const tier = TIER_ORDER.includes(item.tier) ? item.tier : ''
  const current = enchant
    ? `<div class="piece-effect">${icon({ type: enchant.id, tier: item.tier }, 20)}
    <b>${enchant.label}</b> ${
      enchant.id === 'vital' ? '+5 HP/s' : '+' + seals[enchant.id].amount + ' included'
    }</div>`
    : ''
  return `<div class="piece-main">
    ${icon(item, 58)}
    <div><h3>${escape(item.name)}</h3>
    <div class="piece-stat"><b>+${item.value}</b> ${stats[item.statKey]}</div></div>
    <span class="piece-rank rank t${tier}"><span class="sr-only">Tier </span>${tier}</span>
  </div>
  ${item.description ? '<div class="piece-trait">' + escape(UNIQUE_ITEMS[item.unique]?.description || item.description) + '</div>' : ''}
  ${item.affix ? '<div class="piece-effect">' + icon({ type: item.affix.id, tier: item.tier }, 20) + runeLabel(item) + '</div>' : ''}
  ${current}${slotSet(item.armorType)}`
}

function slotEnchant(item) {
  const locked = game.forgeLevel < 10
  const reroll = !!enchantmentOf(item)
  const action = reroll ? 'Reroll' : 'Enchant'
  const cost = locked ? 'Forge level 10 required' : ENCHANT_COST + ' scrap'
  const hint = reroll ? 'Replace current enchantment with a random effect' : 'Roll a random enchantment'
  return `<button class="sub" data-do="enchant" ${locked || game.scraps < ENCHANT_COST ? 'disabled' : ''}
    aria-label="${action}, ${cost}. ${hint}">
    <span>${reroll ? '' : openSocket}${action}</span>
    <small>${locked ? 'Forge 10' : icon('scrap', 17) + ENCHANT_COST}</small>
  </button>`
}

export function slotView(slot) {
  const item = gear.getSlot(slot)
  const spares = presets.spares().filter((i) => i.type === slot).length
  return `<section class="piece">
    ${slotPortrait(slot, item)}
    <div class="piece-actions">
      ${spares ? `<button data-do="alternatives" class="sub">Compare<small>${icon('stash', 17)}${spares}</small></button>` : ''}
      <button data-do="order:${slot}" class="sub" ${journey.lesson < 2 ? 'disabled' : ''}>
        Blueprints<small>From ${icon('scrap', 17)} ${recipeCost(slot)}<span class="sr-only"> scrap</span></small>
      </button>
      ${item ? slotEnchant(item) : ''}
    </div>
    ${journey.lesson < 2 ? '<p>Finish both starter pieces first.</p>' : ''}
  </section>`
}
