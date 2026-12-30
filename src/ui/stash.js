import { compareView } from './compare.js'
import { icon } from './pixels.js'
import { itemBox } from '../items/itemBox.js'
import { presets } from '../items/presets.js'
import { TIER_ORDER } from '../items/itemData.js'
import { runeLabel } from '../items/runes.js'

const choices = {
  type: {
    '': 'All slots',
    leftHand: 'Weapon',
    rightHand: 'Shield',
    helmet: 'Helm',
    bodyArmor: 'Armor',
    coat: 'Mantle',
    boots: 'Boots',
    bag: 'Bag',
    ring: 'Ring',
  },
  armorType: { '': 'All sets', heavy: 'Heavy', death: 'Death', light: 'Light' },
  tier: { '': 'All tiers', ...Object.fromEntries(TIER_ORDER.map((id) => [id, id])) },
}
const stars =
  '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 13 13" fill="currentColor" shape-rendering="crispEdges"><path d="M6 0h1v2h1v2h5v1h-1v1h-1v1h-1v2h1v3H9v-1H8v-1H5v1H4v1H2V9h1V7H2V6H1V5H0V4h5V2h1z"/></svg>'
const squares =
  '<svg aria-hidden="true" width="16" height="16" fill="currentColor"><path d="M0 0h7v7H0zM9 0h7v7H9zM0 9h7v7H0zM9 9h7v7H9z"/></svg>'
const lock =
  '<svg aria-hidden="true" width="13" height="13" viewBox="0 0 13 13" fill="currentColor"><path d="M3 5V2h1V1h5v1h1v3h2v7H1V5zm2 0h3V3H5zM6 7v3h1V7z" fill-rule="evenodd"/></svg>'
const escape = (s) => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;')
const protectedItem = (item) => item.favorite || item.unique || item.enchantment || item.affix || presets.using(item).length > 0

let mode, filters, expanded, notice
const marked = new Set()
function reset() {
  mode = 'card'
  marked.clear()
  filters = { type: '', armorType: '', tier: '', favorite: false }
  expanded = ''
  notice = ''
}
reset()

function matches(item) {
  return Object.entries(filters).every(([k, v]) => !v || item[k] === v)
}

function filterBar() {
  const filtersRow = Object.entries(choices)
    .map(
      ([key, options]) =>
        `<button class="sub ${filters[key] ? 'filtered' : ''}" data-do="bag:filter-${key}"
      aria-expanded="${expanded === key}">${options[filters[key]]}<i></i></button>`
    )
    .join('')
  const picker = expanded
    ? '<div class="bag-picker">' +
      Object.entries(choices[expanded])
        .map(
          ([k, name]) =>
            `<button class="sub" data-do="bag:set-${k}" aria-pressed="${filters[expanded] === k}">
        ${expanded === 'type' && k ? icon(k, 21) : ''}${name}</button>`
        )
        .join('') +
      '</div>'
    : ''
  return `<div class="bag-filters">${filtersRow}
    <button class="sub" data-do="bag:stars" aria-label="Favorites only" aria-pressed="${filters.favorite}">${stars}</button>
  </div>${picker}`
}

function tile(item, i, cursor) {
  const markedItem = marked.has(item)
  const disabled = mode === 'select' && protectedItem(item)
  const set = choices.armorType[item.armorType] || ''
  const label = [
    item.name,
    item.tier,
    set,
    '+' + item.value,
    runeLabel(item),
    item.enchantment?.label,
    item.favorite && 'Favorite',
    disabled && 'Protected',
  ]
    .filter(Boolean)
    .join(', ')
  const mark = disabled
    ? lock
    : markedItem
      ? '✓'
      : item.favorite
        ? stars
        : item.affix || item.enchantment
          ? icon({ type: item.affix?.id || item.enchantment?.id, tier: item.tier }, 16)
          : ''
  const body = `<b class="t${item.tier}">${item.tier}</b>${icon(item, 32)}
    <i>${mark}</i><span>${set} +${item.value}</span>`
  if (mode === 'confirm') return `<div class="stored" role="img" aria-label="${escape(label)}">${body}</div>`
  return `<button class="stored" data-do="bag:item-${i}" aria-label="${escape(label)}"
      ${disabled ? 'disabled' : ''} ${mode === 'select' ? 'aria-pressed="' + markedItem + '"' : 'aria-current="' + (i === cursor) + '"'}>
    ${body}</button>`
}

function view(review, cursor, item) {
  if (mode === 'card') {
    const saved = presets.using(item)
    const linked = saved.length ? `<div class="bag-state">${lock} Preset${saved.length > 1 ? 's' : ''} ${saved.join(', ')}</div>` : ''
    return `<div class="bag-tools">
      <button class="sub" data-do="bag:grid">${squares} Grid</button>
      <button class="sub" data-do="bag:star" aria-pressed="${!!item.favorite}">${stars} Favorite</button>
    </div>${linked}<div class="${item.favorite || saved.length ? 'bag-saved' : ''}">${compareView(item, true)}</div>`
  }
  const cells = []
  for (const [i, entry] of review.entries()) {
    if (matches(entry) && (mode !== 'confirm' || marked.has(entry))) cells.push(tile(entry, i, cursor))
  }
  const selecting = mode === 'select'
  const confirm = mode === 'confirm'
  const actions = confirm
    ? `<button class="sub bag-danger" data-do="bag:destroy">Discard ${marked.size} now</button>
       <button class="sub" data-do="bag:cancel">Cancel</button>`
    : selecting
      ? `<button class="sub" data-do="bag:cancel">Cancel</button>
         <button class="sub bag-danger" data-do="bag:check" ${marked.size ? '' : 'disabled'}>Discard (${marked.size})</button>`
      : `<button class="sub" data-do="bag:card" ${cells.length ? '' : 'disabled'}>Compare</button>
         <button class="sub" data-do="bag:select" ${review.some((i) => matches(i) && !protectedItem(i)) ? '' : 'disabled'}>Select</button>`
  return `<section class="satchel">
    ${!selecting && !confirm ? filterBar() : ''}
    <div class="bag-state" role="status">${
      confirm
        ? 'Permanently discard these items?'
        : selecting
          ? 'Select items to discard'
          : notice || cells.length + ' of ' + review.length
    }
      ${!selecting && !confirm && Object.values(filters).some(Boolean) ? '<button data-do="bag:clear">Clear filters</button>' : ''}
    </div>
    ${cells.length ? '<div class="bag-grid">' + cells.join('') + '</div>' : '<div class="bag-none">No matching gear</div>'}
    <div class="bag-actions">${actions}</div>
  </section>`
}

// The dialog replaces its contents synchronously after an action. Restore
// keyboard focus to a safe control and reveal the current row on grid entry.
function focusAfterRender(selector) {
  if (typeof document === 'undefined') return
  queueMicrotask(() => {
    const target = document.querySelector('#sheet[open][data-screen="stash"] ' + selector)
    target?.focus({ preventScroll: true })
    target?.scrollIntoView({ block: 'nearest' })
  })
}

// The stash snapshot is stable while the dialog is open. Check the stored
// identity again before deleting so a newer roll cannot inherit a selection.
function act(key, review, cursor) {
  const [action, value] = key.split('-')
  notice = ''
  if (action === 'star' && mode === 'card') {
    const item = review[cursor]
    item.favorite = !item.favorite
    itemBox.emit('changed')
  } else if (action === 'grid' && mode === 'card') {
    mode = 'grid'
    focusAfterRender('.stored[aria-current="true"]')
    if (!matches(review[cursor])) filters = { type: '', armorType: '', tier: '', favorite: false }
    return cursor
  } else if (action === 'cancel') {
    mode = 'grid'
    focusAfterRender('[data-do="bag:card"]')
    marked.clear()
    return cursor
  } else if (action === 'item' && (mode === 'grid' || mode === 'select')) {
    const index = Number(value)
    const item = review[index]
    if (!item || !matches(item)) return null
    if (mode === 'grid') {
      mode = 'card'
      focusAfterRender('[data-do="bag:grid"]')
      expanded = ''
      return index
    }
    if (!protectedItem(item)) {
      if (marked.has(item)) marked.delete(item)
      else marked.add(item)
    }
  } else if (action === 'check' && mode === 'select' && marked.size) {
    mode = 'confirm'
    focusAfterRender('[data-do="bag:cancel"]')
    return cursor
  } else if (action === 'destroy' && mode === 'confirm') {
    let removed = 0
    const current = review[cursor]
    for (let i = review.length - 1; i >= 0; i--) {
      const item = review[i]
      if (marked.has(item) && !protectedItem(item) && itemBox.remove(item)) {
        review.splice(i, 1)
        removed++
      }
    }
    marked.clear()
    mode = 'grid'
    focusAfterRender(review.length ? '[data-do="bag:card"]' : '[data-do="close"]')
    notice = 'Discarded ' + removed
    return review.includes(current) ? review.indexOf(current) : Math.min(cursor, review.length - 1)
  } else if (mode === 'grid') {
    if (action === 'card' && review.some(matches)) {
      mode = 'card'
      focusAfterRender('[data-do="bag:grid"]')
      expanded = ''
      return matches(review[cursor]) ? cursor : Math.max(0, review.findIndex(matches))
    }
    if (action === 'filter') {
      expanded = expanded === value ? '' : value
    } else {
      if (action === 'set' && expanded) {
        filters[expanded] = value
        focusAfterRender('[data-do="bag:filter-' + expanded + '"]')
      }
      if (action === 'stars') filters.favorite = !filters.favorite
      if (action === 'clear') filters = { type: '', armorType: '', tier: '', favorite: false }
      if (action === 'select') {
        mode = 'select'
        focusAfterRender('.stored:enabled')
      }
      expanded = ''
    }
  }
  return null
}

export const stash = {
  reset,
  view,
  act,
  get grid() {
    return mode !== 'card'
  },
}
