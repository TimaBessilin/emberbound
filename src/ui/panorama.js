// Low-resolution scenery, independent of the fight's frame loop. The horizon
// stays fixed as the player scrolls through the workshop on a narrow screen.
const views = new WeakMap()

export function panorama(canvas, zone) {
  let view = views.get(canvas)
  if (!view) {
    view = { zone, width: 0, height: 0, frame: 0 }
    views.set(canvas, view)
    const resize = () => {
      const pixel = Math.max(2, Math.min(5, Math.round(canvas.clientWidth / 480)))
      const width = Math.ceil(canvas.clientWidth / pixel)
      const height = Math.ceil(canvas.clientHeight / pixel)
      if (!width || !height || (width === view.width && height === view.height)) return
      cancelAnimationFrame(view.frame)
      canvas.width = view.width = width
      canvas.height = view.height = height
      paint(canvas, view.zone)
    }
    view.observer = new ResizeObserver(resize)
    view.observer.observe(canvas)
    resize()
  }
  if (view.zone === zone) return
  view.zone = zone
  cancelAnimationFrame(view.frame)
  if (!view.width) return
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    paint(canvas, zone)
    return
  }
  const ctx = canvas.getContext('2d')
  const snapshot = () => {
    const c = document.createElement('canvas')
    c.width = canvas.width
    c.height = canvas.height
    return c
  }
  const from = snapshot()
  from.getContext('2d').drawImage(canvas, 0, 0)
  const to = snapshot()
  paint(to, zone)
  const start = performance.now()
  const blend = (now) => {
    const t = Math.max(0, Math.min(1, (now - start) / 680))
    ctx.drawImage(from, 0, 0)
    ctx.globalAlpha = t * t * (3 - 2 * t)
    ctx.drawImage(to, 0, 0)
    ctx.globalAlpha = 1
    if (t < 1) view.frame = requestAnimationFrame(blend)
  }
  view.frame = requestAnimationFrame(blend)
}

const skies = [
  ['#091326', '#152a44', '#3d5765', '#192e3a'],
  ['#071525', '#0b3035', '#206054', '#122337'],
  ['#090e21', '#191945', '#354080', '#151632'],
  ['#130e22', '#482036', '#984239', '#361f30'],
  ['#0c0b1d', '#250e38', '#59205d', '#291436'],
]

function paint(canvas, zone) {
  const { width: w, height: h } = canvas
  const c = canvas.getContext('2d')
  let seed = 1451 + zone * 139
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const roll = (n) => Math.floor(random() * n)
  const px = (x, y, width, height, color) => {
    c.fillStyle = color
    c.fillRect(Math.round(x), Math.round(y), Math.round(width), Math.round(height))
  }
  function glow(x, y, r, color) {
    const g = c.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, color)
    g.addColorStop(1, 'transparent')
    px(x - r, y - r, r * 2, r * 2, g)
  }
  function gradient(colors, stops) {
    const g = c.createLinearGradient(0, 0, 0, h)
    colors.forEach((color, i) => g.addColorStop(stops[i], color))
    px(0, 0, w, h, g)
  }
  gradient(skies[zone], [0, 0.45, 0.76, 1])
  const edge = (x) => Math.abs((2 * x) / w - 1) ** 3
  const ridge = (x, y, k) =>
    Math.floor(h * (y - 0.08 * edge(x)) + 7 * Math.sin(x * 0.039 + k) + 3 * Math.sin(x * 0.082 + k))
  const side = Math.max(6, Math.min(23, Math.round(w * 0.042)))
  const dark = '#070e1e'

  function stars(n, color) {
    for (let i = 0; i < n; i++) {
      const x = roll(w),
        y = roll(h * 0.69)
      if (i % 17 === 0) {
        px(x - 1, y, 3, 1, '#b0dfff45')
        px(x, y - 1, 1, 3, '#b0dfff45')
      }
      px(x, y, 1, 1, i % 4 ? '#87acdc68' : color)
    }
  }
  function pine(x, y, size, shade, light) {
    px(x - 1, y - size, 2, size, shade)
    for (let n = 0; n < size * 0.83; n++) {
      const r = Math.floor(n * 0.16 + (n % Math.ceil(size / 5)) * 0.38)
      px(x - r, y - size + n, 2 * r + 1, 1, shade)
      if (n % 3 === 0) px(x - r, y - size + n, Math.max(1, r * 0.62), 1, light)
    }
  }

  function fields() {
    stars((w * h) / 480, '#c79358')
    // Long cloud banks and alternating pasture ridges in moonlight.
    for (let i = 0; i < w / 27; i++) {
      const x = roll(w),
        y = roll(h * 0.38) + h * 0.26
      for (let j = 0; j < 4; j++) px(x + roll(30), y - roll(5), 10 + roll(24), 1 + roll(2), '#7596bb13')
    }
    for (const [base, shade, light] of [
      [0.64, '#233c53', '#375066'],
      [0.76, '#162b3c', '#2a4552'],
      [0.86, '#122534', '#244442'],
      [0.95, dark, '#153234'],
    ]) {
      for (let x = 0; x < w; x++) {
        const y = ridge(x, base, base * 38)
        px(x, y, 1, h, shade)
        px(x, y, 1, 1 + roll(2), light)
        if (base < 0.8 && roll(17) === 0) pine(x, y, 6 + roll(24), shade, light)
        if (base > 0.8 && roll(3) === 0) {
          const len = 2 + roll(base > 0.9 ? 11 : 5)
          px(x, y - len, 1, len, light)
          px(x + 1, y - len - 2, 1, 3, roll(8) ? light : '#9d814d')
          px(x - 1, y - len / 2, 1, len / 2, light)
        }
      }
    }
    // Fireflies in the tall grass.
    for (let i = 0; i < w / 10; i++) {
      const x = roll(w),
        y = h * (0.68 + random() * 0.29)
      glow(x, y, 6, '#ffc65332')
      px(x, y, 1, 1, '#ffcf76ab')
    }
  }

  function forest() {
    for (let i = 0; i < w / 7; i++) {
      const x = roll(w)
      pine(x, h * 0.85, roll(h * 0.52) + h * 0.16, '#102a34', '#164239')
    }
    for (let layer = 0; layer < 2; layer++) {
      const shade = layer ? dark : '#0e222f',
        light = layer ? '#103133' : '#174541'
      const spacing = layer ? 78 : 36
      for (let x = layer ? side : 0; x < w + spacing; x += spacing + roll(15)) {
        const trunk = layer ? 8 : 4
        const lean = roll(3) - 1
        for (let y = 0; y < h; y += 4) {
          const s = x + lean * Math.floor(y / 28)
          px(s, y, trunk, 4, shade)
          px(s + trunk, y, 1, 4, light)
          if (!roll(10)) px(s - 3, y, 4, 3, shade)
        }
        for (let i = 0; i < 7; i++) {
          const y = h * (0.12 + random() * 0.42)
          const dir = i % 2 ? 1 : -1
          for (let j = 0; j < 10; j++) px(x + dir * j * 2 + 2, y - j, 4, 4, shade)
          for (let j = 0; j < 9; j++) {
            const u = x + 18 * dir + roll(24) - 12,
              v = y - 10 - roll(12)
            px(u - 6, v, 13, 5, light)
            px(u - 4, v - 3, 9, 10, shade)
            px(u - 7, v - 1, 15, 5, shade)
            if (!roll(4)) px(u + 3, v + 4, 1, 5 + roll(16), light)
          }
        }
      }
      for (let x = 0; x < w; x++) {
        const y = ridge(x, layer ? 0.96 : 0.86, layer * 9) + roll(4)
        px(x, y, 1, h, shade)
        if (!roll(4)) pine(x, y, roll(31) + 7, shade, light)
      }
    }
    for (let i = 0; i < w / 3; i++) {
      const x = roll(w),
        y = roll(h)
      glow(x, y, 6, '#4affc733')
      px(x, y, 1, 1, roll(4) ? '#46b99b86' : '#d5f990a6')
    }
  }

  function caves() {
    for (let i = 0; i < 3; i++) {
      const shade = ['#202557', '#151a3d', dark][i]
      for (let x = 0; x < w; x++) {
        const y = ridge(x, 0.7 + 0.12 * i, i * 4) + roll(3)
        const z = h * (0.45 - 0.14 * i + 0.11 * edge(x)) + 7 * Math.cos(x * 0.12 + i)
        px(x, y, 1, h, shade)
        px(x, 0, 1, z, shade)
        if (!roll(12)) {
          const len = roll(36) + 9
          for (let j = 0; j < len; j++)
            px(x + Math.floor(j * 0.17), z - 6 + j, Math.ceil((len - j) * 0.36), 1, shade)
        }
      }
    }
    function quartz(x, y, size, lean) {
      glow(x, y - size * 0.45, size * 1.4, '#387fdf77')
      for (let j = 0; j < size; j++) {
        const u = x + lean * j * 0.27,
          r = Math.max(1, Math.min(size * 0.135, (size - j) * 0.43))
        px(u - r, y - j, 2 * r, 1, '#364c98')
        px(u - r, y - j, r, 1, j < size * 0.58 ? '#4777b7' : '#75b0e4')
        px(u, y - j, 1, 1, '#88e8ff')
      }
    }
    for (const x of [side, w * 0.29, w * 0.58, w - side]) {
      const y = h * (0.93 - 0.09 * edge(x))
      quartz(x - 4, y, 20 + roll(13), -1)
      quartz(x, y, 36 + roll(16), 0.35)
      quartz(x + 5, y, 12 + roll(15), 1)
    }
    for (let x = 0; x < w; x++) px(x, ridge(x, 0.95, 2) + roll(4), 1, h, dark)
  }

  function ruins() {
    stars((w * h) / 900, '#dd8953')
    for (let x = 0; x < w; x += 14 + roll(8)) {
      const y = h * (0.49 + random() * 0.26)
      px(x, y, 14, h, '#351b30')
      for (let k = 0; k < 3; k++) px(x + k * 5, y - 3, 4, 4, '#351b30')
      px(x + 5, y + 6, 2, 5, '#a75b42')
    }
    const r = Math.max(21, Math.min(47, w / 9))
    for (const [x, y, sign] of [
      [side, h * 0.49, 1],
      [w * 0.32, h * 0.75, 1],
      [w * 0.66, h * 0.66, -1],
      [w - side, h * 0.58, -1],
    ]) {
      for (let j = 0; j < h - y; j += 7) {
        px(x - 6, y + j, 13, 7, '#180f22')
        px(x - 5, y + j, 11, 6, '#27192c')
        px(x + sign * 5, y + j, 2, 6, '#65313a')
      }
      px(x - 9, y - 2, 19, 5, '#180f22')
      px(x - 8, y - 3, 17, 2, '#754037')
      // Missing voussoirs leave a jagged break in each arch.
      for (let j = 0; j < r + 9; j++) {
        const inner = Math.sqrt(Math.max(0, r * r - j * j))
        const outer = Math.sqrt((r + 9) ** 2 - j * j)
        const width = outer - inner - (j > r - 3 ? roll(5) : 0)
        const u = x + sign * (r - inner)
        px(u, y - j - 3, -sign * width, 1, '#25182b')
        px(u, y - j - 3, sign, 1, '#9a5940')
      }
      for (let j = 0; j < 12; j++) px(x - 9 + roll(14), y + roll(9) - 3, 2, roll(16), '#131829')
    }
    for (let x = 0; x < w; x += 4) px(x, ridge(x, 0.88, 2) - roll(7), 4, h, dark)
  }

  function abyss() {
    stars((w * h) / 460, '#ca5ecb')
    // Basalt shelves hanging over shafts of ember light.
    for (let i = 0; i < 3; i++) {
      for (let x = -1; x < w; ) {
        const len = 5 + roll(13)
        const y = h * (0.54 + i * 0.16 + 0.15 * Math.sin(x * 0.063 + i) + random() * 0.08)
        const shade = ['#30173e', '#190e2d', '#090b1c'][i]
        px(x, y, len, h, shade)
        px(x, y, len, 1, '#853c74')
        px(x + 1, y + 1, 1, roll(25), '#c353654a')
        if (!roll(4)) glow(x, y, 17, '#ec455844')
        x += len
      }
    }
    for (let i = 0; i < w * 0.46; i++) {
      const x = roll(w),
        y = h * (0.26 + random() * 0.74)
      glow(x, y, 5, '#ff4e2b48')
      px(x, y, 1, 1 + roll(2), roll(3) ? '#fa724481' : '#ffbc68')
    }
  }
  ;[fields, forest, caves, ruins, abyss][zone]()
  // Hold the middle in shadow so labels and character silhouettes stay legible.
  const veil = c.createLinearGradient(0, 0, w, 0)
  for (const [pos, color] of [
    [0, '#09112211'],
    [0.16, '#09112280'],
    [0.53, '#0911229c'],
    [0.86, '#09112280'],
    [1, '#09112211'],
  ])
    veil.addColorStop(pos, color)
  px(0, 0, w, h, veil)
  gradient(['#08102094', '#08102021', '#08102000'], [0, 0.35, 1])
}
