const clip = (v) => Math.max(0, Math.min(1, v))
export const ramp = (t, a, b) => {
  const p = clip((t - a) / (b - a))
  return p * p * (3 - 2 * p)
}
export const peak = (t, a, b, end) => ramp(t, a, b) * (1 - ramp(t, b, end))
