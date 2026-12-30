import { W, H } from './knights/pixels.js'

function memo(cache, key, limit, build) {
  if (!cache.has(key)) {
    if (cache.size >= limit) cache.delete(cache.keys().next().value)
    cache.set(key, build())
  }
  return cache.get(key)
}
const frames = new Map(),
  portraits = new Map()
function runs(pixels, x, y, w, h, paint) {
  for (let row = y; row < y + h; row++) {
    for (let start = x, end; start < x + w; start = end) {
      const offset = row * W,
        color = pixels[start + offset]
      end = start + 1
      while (end < x + w && pixels[end + offset] === color) end++
      if (color) paint(start - x, row - y, end - start, color)
    }
  }
}
// Keep only recently used tiles, including equipment changes. The y anchor
// for both lineups is the ground row of an Art Studio cell.
export function paintCell(c, key, pixels, x, y, anchor, unit) {
  const frame = memo(frames, key, 96, () => {
    const tile = document.createElement('canvas')
    tile.width = W
    tile.height = H
    const ctx = tile.getContext('2d')
    runs(pixels(), 0, 0, W, H, (x, y, n, color) => {
      ctx.fillStyle = color
      ctx.fillRect(x, y, n, 1)
    })
    return tile
  })
  c.save()
  c.imageSmoothingEnabled = false
  c.drawImage(frame, Math.round(x - anchor * unit), Math.round(y - 54 * unit), W * unit, H * unit)
  c.restore()
}
export function portraitCell(key, pixels, x, y, size, style) {
  return memo(portraits, key, 40, () => {
    const paths = new Map()
    runs(pixels(), x, y, size, size, (x, y, n, c) => {
      paths.set(c, (paths.get(c) || '') + 'M' + x + ' ' + y + 'h' + n + 'v1h-' + n + 'z')
    })
    const art = Array.from(paths, ([c, d]) => '<path fill="' + c + '" d="' + d + '"/>').join('')
    return (
      '<svg class="' +
      style +
      '" aria-hidden="true" viewBox="0 0 ' +
      size +
      ' ' +
      size +
      '" shape-rendering="crispEdges">' +
      art +
      '</svg>'
    )
  })
}
