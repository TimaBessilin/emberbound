// Share horizontal runs between the forge canvas and the menu and HUD symbols.
export function pixelRuns(pixels) {
  const inks = new Map()
  for (let i = 0; i < pixels.length; i++) {
    const color = pixels[i]
    if (!color) continue
    const x = i % 24,
      y = Math.floor(i / 24)
    while (i % 24 < 23 && pixels[i + 1] === color) i++
    if (!inks.has(color)) inks.set(color, [])
    inks.get(color).push([x, y, (i % 24) - x + 1])
  }
  return inks
}

// Define each icon once, even when it appears in a list or on every combat tick.
export function glyph(id, size, getRuns) {
  const wrap = (body) =>
    `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" shape-rendering="crispEdges">${body}</svg>`
  if (!globalThis.document?.getElementById(id)) {
    const paths = Array.from(getRuns(), ([color, runs]) => {
      const d = runs.map(([x, y, w]) => `M${x} ${y}h${w}v1h-${w}z`).join('')
      return `<path fill="${color}" d="${d}"/>`
    }).join('')
    const defs = globalThis.document?.getElementById('item-glyphs')
    if (!defs) return wrap(paths)
    defs.insertAdjacentHTML('beforeend', `<g id="${id}">${paths}</g>`)
  }
  return wrap(`<use href="#${id}"/>`)
}
