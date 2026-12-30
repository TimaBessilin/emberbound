import { gameManager as game } from '../core/gameManager.js'
import { classManager as job, CLASS_DEFS } from '../core/classManager.js'
import { equipmentManager as gear } from '../items/equipmentManager.js'
import { CLASS_ARMOR_TYPE } from '../items/itemData.js'
import { presets, prices } from '../items/presets.js'
import { animateLoadout, selectSet } from './wardrobe.js'
import { icon } from './pixels.js'

const names = { leftHand: 'Weapon', helmet: 'Helm', bodyArmor: 'Armor', coat: 'Mantle',
  boots: 'Boots', rightHand: 'Shield', ring: 'Ring', bag: 'Bag' }
const slots = Object.keys(names)
const button = (action, text, cls = 'sub', extra = '') =>
  `<button data-do="preset:${action}" class="${cls}" ${extra}>${text}</button>`
let index = 0
let mode = 'gear'

export function showingPresets() {
  return mode !== 'gear'
}

export function presetAction(action) {
  const entry = presets.entries[index]
  if (action === 'gear') mode = 'gear'
  else if (action === 'open') {
    index = presets.active ?? 0
    mode = 'browse'
  } else if (mode === 'gear') return
  else if (/^number[123]$/.test(action)) {
    index = Number(action.at(-1)) - 1
    mode = 'browse'
  } else if (!presets.opened[index]) {
    if (action === 'unlock' + (index + 1)) presets.unlock(index)
  } else if (action === 'done') mode = 'browse'
  else if (mode === 'confirm' && action === 'remove') {
    presets.clear(index)
    mode = 'browse'
  } else if (action === 'write' && !entry && mode === 'browse') {
    presets.save(index)
  } else if (mode === 'browse' && entry) {
    if (action === 'clear') mode = 'confirm'
    else if (action === 'wear' && presets.equip(index)) {
      selectSet(CLASS_ARMOR_TYPE[entry.id] ?? null)
      return true
    }
  }
}

export function drawPresets() {
  for (const canvas of document.querySelectorAll('#work canvas[data-model]:not([data-live])')) {
    canvas.dataset.live = '1'
    const entry = presets.entries[Number(canvas.dataset.model)]
    animateLoadout(canvas, entry.id, entry.outfit)
  }
}

export function reservedPiece(slot) {
  const entry = presets.entries[index]
  if (mode !== 'browse' || !entry?.outfit[slot]) return null
  const item = presets.preview(entry).pieces[slot]
  return item !== gear.getSlot(slot) ? item : null
}

function shelf({ pieces, missing = [] }, saved) {
  const cells = slots.map(slot => {
    const item = pieces[slot]
    const lost = missing.includes(slot)
    const value = item ? '+' + item.value : lost ? '?' : '–'
    const body = `${icon(item || slot, 36)}<span class="sr-only">${names[slot]}</span><span>${value}</span>`
    const cls = 'kit-glyph ' + (item ? 't' + item.tier : lost ? 'lost' : 'empty')
    if (!saved || !item) return `<div class="${cls}">${body}</div>`
    const worn = item === gear.getSlot(slot)
    return `<button class="${cls}" data-do="${worn ? 'slot' : 'reserve'}:${slot}"
      aria-label="${worn ? 'Worn' : 'Compare'} ${names[slot]} ${item.tier} ${value}">${body}</button>`
  })
  return `<div class="kit-shelf">${cells.join('')}</div>`
}

function stats(m) {
  return `<span class="kit-values"><span>${icon('leftHand',18)}+${m.attackBonus} ATK</span><span>${icon('rightHand',18)}+${m.defenseBonus} DEF</span></span>`
}

const labelOf = preset => preset.id ? CLASS_DEFS[preset.id].name : 'Mixed'
const bin = `<svg viewBox="0 0 16 16" width="18" height="18" fill="currentColor" aria-hidden="true" shape-rendering="crispEdges">
  <path d="M6 1h4v1H6zM2 3h12v2H2zM3 6h2v7h6V6h2v8h-1v1H4v-1H3zM6 6h1v6H6zM9 6h1v6H9z"/>
</svg>`
const stand = symbol => `<svg class="kit-vacant" aria-hidden="true" viewBox="0 0 64 72" shape-rendering="crispEdges">
  <path fill="#0a121e" d="M4 6H60V12H4zM9 62H55V68H9z"/>
  <path fill="#3d5166" d="M5 6H59V9H5zM10 62H54V65H10zM15 59H49V62H15z"/>
  <path fill="#91a8b9" d="M15 59H49V60H15zM5 5H10V10H5zM54 5H59V10H54z"/>
  <path fill="#1d2f46" stroke="#4e647b" d="M14 5H50V55L32 48L14 55Z"/>
  <path fill="#334962" d="M17 6H19V51H17zM45 6H47V51H45z"/>
  ${symbol}
</svg>`
const vacant = stand('<path fill="#a6b9ce" d="M30 20H34V27H41V31H34V38H30V31H23V27H30Z"/>')
const lockedStand = stand(`
  <path fill="#0c1525" d="M23 23V15H26V12H38V15H41V23H44V39H20V23Z"/>
  <path fill="#7e96ad" d="M25 24V16H28V14H36V16H39V24H35V18H29V24Z"/>
  <path fill="#d5e2e6" d="M26 21V16H28V14H35V16H29V18H28V21Z"/>
  <path fill="#9f502a" d="M22 24H42V37H22Z"/>
  <path fill="#e5a64b" d="M22 24H42V34H22Z"/>
  <path fill="#ffde8b" d="M22 24H42V26H24V33H22Z"/>
  <path fill="#372331" d="M30 27H34V30H33V34H31V30H30Z"/>
`)
function unlockPanel(i) {
  const { currency, label, cost, sprite } = prices[i]
  const have = game[currency]
  const small = currency === 'scraps' && game.maxScraps < cost && have < cost
  const hint = small ? 'Equip a bag with at least +'+(cost-game.maxScraps+gear.maxScrapsBonus)+' capacity' :
    have < cost ? 'Need '+(cost-have)+' more '+label.toLowerCase() : ''
  const balance = `<div class="slot-balance">
    ${icon(small ? gear.getSlot('bag') || 'bag' : sprite,46)}
    <div><strong>${small ? 'Bag capacity' : label}</strong>
      <b>${small ? game.maxScraps : have} <span>/ ${cost}</span></b>
      <i style="--filled:${100*Math.min(1,(small ? game.maxScraps : have)/cost)}%"></i>
    </div></div>`
  return `<div class="slot-funds">${balance}
    ${hint ? '<span class="kit-subtitle" role="status">'+hint+'</span>' : ''}</div>
    <div class="kit-actions">${button('unlock'+(i+1),'Unlock preset '+(i+1)+
      '<span class="slot-price">'+icon(sprite,21)+cost+'<span class="sr-only"> '+label+'</span></span>',
      'primary',have < cost ? 'disabled':'')}</div>`
}
export function presetView() {
  const { entries: numbered, opened } = presets
  const details = numbered.map(entry => entry && presets.preview(entry))
  const chosen = numbered[index]
  const worn = presets.active
  const preview = chosen ? details[index] : {pieces:gear.getSerializableState().slots,stats:gear}
  const models = numbered.map((preset,i)=>{
    const selected = index===i
    if (!opened[i]) {
      const {sprite,cost,label} = prices[i]
      return button('number'+(i+1),`<b class="kit-index">${i+1}</b>${lockedStand}
        <strong>${icon(sprite,21)}${cost}</strong><small>${label}</small>`,'kit-model locked',
        `aria-pressed="${selected}" aria-label="Preset ${i+1} locked, ${cost} ${label}"`)
    }
    const title = preset ? labelOf(preset) : 'Empty'
    const art = preset ? `<canvas width="392" height="456" data-model="${i}" aria-hidden="true"></canvas>` : vacant
    const missing = details[i]?.missing
    const status = missing?.length ? missing.length > 1 ? missing.length+' missing' : names[missing[0]]+' missing' : ''
    const mark = i === worn ? '<span class="worn" aria-hidden="true">✓</span>' : ''
    return button('number'+(i+1),`<b class="kit-index">${i+1}${mark}</b>${art}<strong>${title}</strong>
      ${status ? `<small class="lost">${status}</small>` : ''}`,
      'kit-model '+(preset ? preset.id || 'mixed' : 'vacant'),
      `aria-pressed="${selected}" aria-label="Preset ${i+1}, ${title} ${i === worn ? 'Active' : status}"`)
  }).join('')
  const heading = `<section class="kit kit-numbered" aria-label="Gear presets">
    <div class="row"><h2>Presets</h2>${button('gear','Equipment ›','kit-link')}</div>
    <div class="kit-lineup">${models}</div>`
  if (!opened[index]) return heading + unlockPanel(index) + '</section>'
  const cancel = button('done','Cancel')
  const n = index+1
  const equipped = labelOf({id: job.selectedClass})
  const clear = button('clear', bin, 'sub slot-bin',
    `aria-label="Clear preset ${n}" title="Clear preset ${n}"`)
  let actions, caption = ''
  if (mode === 'confirm') {
    caption = 'Clear preset '+n+'? You keep all gear.'
    actions = button('remove',bin+'Clear preset','sub slot-clear') + cancel
  } else if (!chosen) {
    caption = equipped+' gear equipped'
    const label = numbered.some(Boolean) ? 'Copy current &amp; switch' : 'Save current'
    actions = button('write',label,'primary',Object.values(preview.pieces).some(Boolean) ? '' : 'disabled')
  } else if (worn === index) {
    actions = button('wear', 'Active', 'primary', 'disabled') + clear
  } else {
    actions = preview.ready ? button('wear','Equip','primary',`aria-label="Equip preset ${n}, ${labelOf(chosen)}"`) : ''
    actions += clear
  }
  return `${heading}
    ${shelf(preview, chosen && mode === 'browse')}
    ${caption ? '<span class="kit-subtitle" role="status">'+caption+'</span>' : stats(preview.stats)}
    <div class="kit-actions slot-${mode}" aria-live="polite">${actions}</div>
  </section>`
}
