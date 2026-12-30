export const W = 80,
  H = 64
export const durations = {
  idle: [160, 140, 150, 170, 170, 140, 150, 170],
  slash: [80, 80, 95, 45, 75, 50, 60, 70, 85, 120],
  heavy: [110, 95, 100, 120, 120, 55, 95, 65, 80, 95, 100, 150],
  hurt: [65, 100, 100, 135],
}

// The rasterizer is shared by the editor and the headless sprite-sheet tests.
// Each entry is either transparent (null) or a flat RGB swatch.
export function render(draw, clip = 'idle', i = 0, bounds = null) {
  const pixels = Array(W * H).fill(null)
  function dot(x, y, color) {
    x = Math.round(x)
    y = Math.round(y)
    if (x >= 0 && y >= 0 && x < W && y < H) pixels[y * W + x] = color
    else if (bounds) bounds.push([x, y])
  }
  function line(x, y, X, Y, color) {
    x = Math.round(x)
    y = Math.round(y)
    X = Math.round(X)
    Y = Math.round(Y)
    const steps = Math.max(1, Math.abs(X - x), Math.abs(Y - y))
    for (let n = 0; n <= steps; n++) dot(x + ((X - x) * n) / steps, y + ((Y - y) * n) / steps, color)
  }
  function rect(x, y, w, h, color) {
    for (let dy = 0; dy < h; dy++) for (let dx = 0; dx < w; dx++) dot(x + dx, y + dy, color)
  }
  function poly(points, color) {
    const ys = points.map((a) => a[1])
    for (let y = Math.ceil(Math.min(...ys)); y <= Math.max(...ys); y++) {
      const xs = []
      points.forEach(([x1, y1], i) => {
        const [x2, y2] = points[(i + 1) % points.length]
        if (y1 > y !== y2 > y) xs.push(x1 + ((x2 - x1) * (y - y1)) / (y2 - y1))
      })
      xs.sort((a, b) => a - b)
      for (let j = 0; j + 1 < xs.length; j += 2)
        for (let x = Math.ceil(xs[j]); x <= xs[j + 1]; x++) dot(x, y, color)
    }
    points.forEach((a, i) => line(...a, ...points[(i + 1) % points.length], color))
  }
  function stamp(x, y, rows, palette) {
    rows.forEach((row, v) => {
      for (let u = 0; u < row.length; u++) {
        const ch = row[u]
        if (ch === '.' || ch === ' ') continue
        if (!palette[ch]) throw new Error('Unknown ink ' + ch + ' in ' + row)
        dot(x + u, y + v, palette[ch])
      }
    })
  }
  draw({ dot, rect, line, poly, stamp }, clip, i)
  return pixels
}
