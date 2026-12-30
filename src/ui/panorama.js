import { horizon } from './horizon.js'

// The landscape is painted once per scene tick at its native pixel scale.
// Frame the horizon relative to the road, not the centre of the browser:
// on desktop the right third of the window belongs to the workbench.
export function camera(stage, width, height) {
  const unit = Math.max(stage.width / 355, width <= 810 ? width / 448 : 0)
  const density = Math.max(unit, width / 1080, height / 1080)
  const w = Math.ceil(width / density),
    h = Math.ceil(height / density)
  const scale = unit / density
  return {
    w,
    h,
    x: Math.round((stage.left + stage.width / 2) / density - 224 * scale),
    y: Math.round(stage.top / density - 27 * scale),
    artW: Math.round(448 * scale),
    artH: Math.round(224 * scale),
  }
}

// Cut a soft window for the live landscape into a fixed, darker vista.
// Create this plate only on resize or travel, never per animation frame.
function outskirts(w, h, zone) {
  const plate = document.createElement('canvas')
  plate.width = w
  plate.height = h
  horizon(plate, zone)
  const c = plate.getContext('2d')
  c.fillStyle = '#09132461'
  c.fillRect(0, 0, w, h)
  return plate
}

function windowMask({ w, h, x, y, artW, artH }) {
  const plate = document.createElement('canvas')
  plate.width = w
  plate.height = h
  const c = plate.getContext('2d')
  const veil = c.createLinearGradient(0, y, 0, y + artH)
  for (const [offset, opacity] of [
    [0, 1],
    [0.045, 0.39],
    [0.115, 0.05],
    [0.37, 0.06],
    [0.69, 0.13],
    [0.82, 0.28],
    [0.93, 0.67],
    [1, 1],
  ])
    veil.addColorStop(offset, 'rgba(9,19,36,' + opacity + ')')
  c.fillStyle = veil
  c.fillRect(0, 0, w, h)
  const wings = c.createLinearGradient(x, 0, x + artW, 0)
  for (const [offset, opacity] of [
    [0, 1],
    [0.1, 0.18],
    [0.18, 0],
    [0.83, 0],
    [0.94, 0.29],
    [1, 1],
  ])
    wings.addColorStop(offset, 'rgba(6,11,23,' + opacity + ')')
  c.fillStyle = wings
  c.fillRect(0, 0, w, h)
  return plate
}

export function panorama(canvas) {
  const c = canvas.getContext('2d')
  let layout, shade, fringe, biome, prev
  return function project(image, stage, force, zone, fade) {
    const view = camera(stage, canvas.clientWidth, canvas.clientHeight)
    const { w, h, x, y, artW, artH } = view
    const key = [w, h, x, y, artW, artH].join('/')
    if (!w || !h || (!force && key === layout)) return
    if (key !== layout) shade = windowMask(view)
    layout = key
    if (biome !== zone || !fringe || w !== fringe.width || h !== fringe.height) {
      prev = biome !== zone ? fringe : null
      fringe = outskirts(w, h, zone)
      biome = zone
    }
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w
      canvas.height = h
    }
    c.imageSmoothingEnabled = false
    c.drawImage(fringe, 0, 0)
    if (prev && fade > 0) {
      c.globalAlpha = fade
      c.drawImage(prev, 0, 0, w, h)
      c.globalAlpha = 1
    } else prev = null
    // Retain the peripheral vista wherever the mask is opaque.
    c.save()
    c.globalCompositeOperation = 'destination-in'
    c.drawImage(shade, 0, 0)
    c.globalCompositeOperation = 'destination-over'
    c.drawImage(image, x, y, artW, artH)
    c.restore()
  }
}
