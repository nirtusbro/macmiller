// A face drawn without lifting the pen. Seeded, so every number is a different person.
export type Pt = [number, number]
export const rng = (seed: number) => () => {
  seed |= 0; seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
export function faceControl(seed: number): Pt[] {
  const r = rng(seed * 7919 + 13), j = (a: number) => (r() - 0.5) * 2 * a
  const w = 0.58 + j(0.17), top = 0.84 + j(0.12), jaw = -0.72 + j(0.12), hair = Math.floor(r() * 5), flip = r() > 0.5 ? -1 : 1, open = r() > 0.6 ? 0.1 + r() * 0.08 : 0, tilt = j(0.16)
  const ey = 0.16 + j(0.08), ex = 0.25 + j(0.04), es = 0.07 + r() * 0.12, es2 = 0.07 + r() * 0.12
  const nl = -0.16 + j(0.09), nx = 0.1 + r() * 0.16, dir = r() > 0.5 ? 1 : -1
  const my = -0.42 + j(0.05), mw = 0.12 + r() * 0.2, sm = j(0.15), brow = 0.13 + r() * 0.08
  const loop = (cx: number, cy: number, rx: number, ry: number, from: number, turns: number, n: number): Pt[] =>
    Array.from({ length: n }, (_, i) => { const a = from + (i / (n - 1)) * Math.PI * 2 * turns; return [cx + Math.cos(a) * rx * (1 - i * 0.018), cy + Math.sin(a) * ry * (1 - i * 0.018)] as Pt })
  const crown: Pt[] = hair === 0 ? Array.from({ length: 7 }, (_, i) => { const t = i / 6, x = -w * 0.82 + t * w * 1.7, y = top - 0.24 + Math.sin(t * Math.PI) * 0.26; return loop(x, y, 0.13, 0.13, -Math.PI / 2, -1.15, 7) }).flat()
    : hair === 1 ? Array.from({ length: 13 }, (_, i) => { const t = i / 12, x = -w * 0.95 + t * w * 1.9, y = top - 0.3 + Math.sin(t * Math.PI) * 0.26; return [x + 0.05, y + (i % 2 ? 0.2 : 0)] as Pt })
    : hair === 2 ? [[-w * 0.98, 0.5], [-w * 0.7, top - 0.02], [0, top + 0.1], [w * 0.72, top - 0.04], [w * 1.02, 0.52], [w * 1.62, 0.44], [w * 1.66, 0.38], [w * 0.9, 0.42], [-w * 0.7, 0.47], [w * 0.7, 0.44]]
    : hair === 3 ? [[-w * 1.05, 0.5], [-w * 0.9, top], [-0.1, top + 0.2], [w * 0.6, top + 0.02], [w * 0.2, 0.56], [-w * 0.5, 0.52], [w * 0.3, 0.62], [w * 0.95, 0.5]]
    : [[-w * 0.98, 0.46], [-w * 0.6, top - 0.08], [0.02, top + j(0.05)], [w * 0.68, top - 0.14], [w * 0.98, 0.42]]
  const p: Pt[] = [
    [-1.25, -1.02 + j(0.05)], [-0.62, -0.98], [-0.26, -0.92], [-0.3, -0.72],
    [-w * 0.72, jaw + 0.22], [-w, -0.1 + j(0.06)], [-w * 1.17, 0.08], [-w * 1.14, 0.24], [-w * 0.98, 0.16],
    ...crown, [w * 0.95, 0.24],
    [ex + 0.16, ey + brow], [ex - 0.05, ey + brow + 0.05 + j(0.04)], [ex - es, ey + 0.04],
    ...loop(ex, ey, es, es * 0.62, Math.PI, 1.6, 12),
    [0.07, ey + 0.05], [0.02 + 0.03 * dir, ey - 0.12], [nx * dir, nl], [nx * dir * 0.55, nl - 0.07], [-0.07 * dir, nl - 0.03],
    [-0.05, ey - 0.02], [-0.08, ey + brow * 0.7], [-ex, ey + brow + 0.04 + j(0.05)], [-ex - 0.17, ey + brow - 0.05], [-ex - es2, ey],
    ...loop(-ex, ey, es2, es2 * 0.6, Math.PI, -1.55, 12),
    [-ex + 0.03, -0.12], [-mw - 0.05, my + 0.03 + sm], [-mw * 0.45, my + 0.055], [0, my + 0.03], [mw * 0.5, my + 0.055], [mw, my + 0.02 - sm * 0.6],
    [mw * 0.4, my - 0.075 - open], [-mw * 0.3, my - 0.07 - open], [-mw * 0.6, my + 0.005], [mw * 0.85, my + 0.005],
    [w * 0.78, -0.36], [w * 0.62, jaw + 0.16], [w * 0.2, jaw - 0.04], [-0.06, jaw - 0.02], [0.16, jaw - 0.06], [0.3, -0.88], [0.62, -0.98], [1.25, -1.02 + j(0.05)],
  ]
  const turn = (x: number, y: number): Pt => { const k = Math.max(0, Math.min(1, (y + 0.95) / 0.5)); return [(x + tilt * y * k * 0.8) * flip, y] }
  const q = p.map(([x, y], i) => (i > 1 && i < p.length - 2 ? turn(x, y) : [x * flip, y] as Pt))
  return q.map(([x, y], i) => (i > 1 && i < q.length - 2 ? [x + j(0.012), y + j(0.012)] : [x, y]) as Pt)
}
/** Catmull-Rom through the control points, resampled evenly by length. */
export function smoothPath(c: Pt[], n: number): Pt[] {
  const d: Pt[] = []
  for (let i = 0; i < c.length - 1; i++) {
    const a = c[Math.max(0, i - 1)], b = c[i], e = c[i + 1], f = c[Math.min(c.length - 1, i + 2)]
    for (let k = 0; k < 10; k++) {
      const t = k / 10, t2 = t * t, t3 = t2 * t
      const q = (m: 0 | 1) => 0.5 * (2 * b[m] + (e[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * e[m] - f[m]) * t2 + (3 * b[m] - a[m] - 3 * e[m] + f[m]) * t3)
      d.push([q(0), q(1)])
    }
  }
  d.push(c[c.length - 1])
  const L = [0]
  for (let i = 1; i < d.length; i++) L.push(L[i - 1] + Math.hypot(d[i][0] - d[i - 1][0], d[i][1] - d[i - 1][1]))
  const T = L[L.length - 1], out: Pt[] = []
  let k = 0
  for (let i = 0; i < n; i++) {
    const s = (i / (n - 1)) * T
    while (k < L.length - 2 && L[k + 1] < s) k++
    const u = (s - L[k]) / (L[k + 1] - L[k] || 1)
    out.push([d[k][0] + (d[k + 1][0] - d[k][0]) * u, d[k][1] + (d[k + 1][1] - d[k][1]) * u])
  }
  return out
}
export const svgPath = (p: Pt[], s = 100) => p.map(([x, y], i) => `${i ? 'L' : 'M'}${(x * s).toFixed(1)} ${(-y * s).toFixed(1)}`).join('')
