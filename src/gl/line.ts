import { faceControl, smoothPath, type Pt } from './faceline'
import { END, H, lateral, ride } from './ride'
import type { WorldName } from './worlds'

export const N = 480
export interface Ctx { asp: number; time: number; P: number; anchor: [number, number, number, number]; spin: number; mouse: [number, number]; level: number; disc: [number, number, number] }
export interface Style { color: [number, number, number]; width: number; alpha: number; twin?: number }
const TAU = Math.PI * 2
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
const resample = (c: Pt[]) => {
  const L = [0]; for (let i = 1; i < c.length; i++) L.push(L[i - 1] + Math.hypot(c[i][0] - c[i - 1][0], c[i][1] - c[i - 1][1]))
  const T = L[L.length - 1], out: Pt[] = []; let k = 0
  for (let i = 0; i < N; i++) { const s = (i / (N - 1)) * T; while (k < L.length - 2 && L[k + 1] < s) k++; const u = (s - L[k]) / (L[k + 1] - L[k] || 1); out.push([lerp(c[k][0], c[k + 1][0], u), lerp(c[k][1], c[k + 1][1], u)]) }
  return out
}
// Pittsburgh in one stroke: hills, a suspension bridge, downtown, the point, home.
const bridge = (x0: number, x1: number, deck: number, h: number): Pt[] => {
  const o: Pt[] = [], w = x1 - x0, a = x0 + w * 0.2, b = x1 - w * 0.2
  o.push([x0, deck]); for (let i = 1; i <= 6; i++) { const t = i / 6; o.push([lerp(x0, a, t), deck + h * t * t]) }
  o.push([a, deck - 0.09], [a, deck + h])
  for (let i = 1; i < 16; i++) { const t = i / 16; o.push([lerp(a, b, t), deck + h * (1 - 0.86 * 4 * t * (1 - t))]) }
  o.push([b, deck + h], [b, deck - 0.09], [b, deck + h]); for (let i = 5; i >= 0; i--) { const t = i / 6; o.push([lerp(x1, b, t), deck + h * t * t]) }
  o.push([x0, deck], [x1, deck]); return o
}
const box = (x: number, w: number, h: number, base: number): Pt[] => [[x, base], [x, h], [x + w, h], [x + w, base]]
const B = -0.3
const skyline = resample([
  [-1, -0.12], [-0.93, -0.07], [-0.85, -0.05], [-0.78, -0.1], [-0.71, -0.2], [-0.66, B],
  ...bridge(-0.64, -0.2, B, 0.27), [-0.17, B],
  ...box(-0.15, 0.045, -0.02, B), ...box(-0.095, 0.05, 0.12, B), [-0.04, B], [-0.04, 0.2], [-0.028, 0.2], [-0.028, 0.27], [-0.016, 0.27], [-0.016, 0.2], [0.0, 0.2], [0.0, B],
  ...box(0.012, 0.055, 0.34, B), [0.08, B], [0.08, 0.1], [0.095, 0.17], [0.11, 0.1], [0.125, 0.17], [0.14, 0.1], [0.14, B],
  ...box(0.155, 0.05, 0.04, B), ...box(0.215, 0.05, 0.22, B), ...box(0.275, 0.04, -0.08, B), [0.33, B],
  ...bridge(0.35, 0.68, B, 0.2), [0.71, B], [0.76, -0.19], [0.82, -0.1], [0.86, -0.09], [0.86, -0.03], [0.885, 0.01], [0.91, -0.03], [0.91, -0.08], [1, -0.03],
])
// one sleepless face after another, all from the same line
const LOOKS = [4, 9, 2, 17, 12, 21, 7, 15].map(n => smoothPath(faceControl(n), N))
const bez = (a: Pt, b: Pt, c: Pt, u: number): Pt => { const v = 1 - u; return [v * v * a[0] + 2 * v * u * b[0] + u * u * c[0], v * v * a[1] + 2 * v * u * b[1] + u * u * c[1]] }
// front crawl in one stroke: the wake, a leg out and back, the back, an arm out and back, the other arm, the head
const crawl = (t: number, c: Ctx): [number, number, number] => {
  const S = Math.min(0.46, c.asp * 0.36), ph = c.P * TAU * 15 + c.time * 0.5, tilt = lerp(-0.42, 0.36, ss(0.2, 0.8, c.P)) + Math.sin(ph) * 0.03
  const kick = Math.sin(ph * 3), hip: Pt = [-0.72, 0.03 * Math.sin(ph)], sh: Pt = [0, 0.03 * Math.cos(ph)]
  const foot = (s: number): Pt => [-1.62, 0.16 * kick * s - 0.02], knee = (s: number): Pt => [-1.12, 0.09 * Math.sin(ph * 3 + 0.9) * s + 0.02]
  const arm = (a: number): [Pt, Pt] => { const up = Math.max(0, Math.sin(a)), e: Pt = [sh[0] + Math.cos(a) * 0.4, sh[1] + Math.sin(a) * 0.4], b = a - 0.15 - up * 1.0; return [e, [e[0] + Math.cos(b) * 0.46, e[1] + Math.sin(b) * 0.46]] }
  const C = Math.cos(tilt), D = Math.sin(tilt), cx = 0.1 * Math.sin(ph * 0.5) * 0.3 + S * 0.35, cy = 0.05 * Math.sin(c.time * 0.5)
  const W = (p: Pt): Pt => [cx + (p[0] * C - p[1] * D) * S, cy + (p[0] * D + p[1] * C) * S]
  const limb = (e: Pt, h: Pt, u: number) => { const v = 1 - Math.abs(u * 2 - 1); return bez(sh, [e[0] * 1.25, e[1] * 1.25], h, v) }
  if (t < 0.36) { const u = t / 0.36, f = W(foot(1)), k = 1 - u; return [lerp(-c.asp * 1.04, f[0], u), f[1] + (k * 0.25) * tilt * -1.2 + Math.sin(u * 26 - c.time * 1.6 - ph) * 0.035 * Math.sin(u * Math.PI), 0.7 + u * 0.5] }
  let q: Pt
  if (t < 0.44) q = bez(foot(1), knee(1), hip, (t - 0.36) / 0.08)
  else if (t < 0.54) { const v = 1 - Math.abs((t - 0.44) / 0.05 - 1); q = bez(hip, knee(-1), foot(-1), v) }
  else if (t < 0.61) q = bez(hip, [-0.36, 0.07], sh, (t - 0.54) / 0.07)
  else if (t < 0.73) { const [e, h] = arm(-ph); q = limb(e, h, (t - 0.61) / 0.12) }
  else if (t < 0.85) { const [e, h] = arm(-ph + Math.PI); q = limb(e, h, (t - 0.73) / 0.12) }
  else { const u = (t - 0.85) / 0.15; if (u < 0.12) q = [lerp(sh[0], 0.12, u / 0.12), lerp(sh[1], 0.04, u / 0.12)]; else { const a = Math.PI + 0.3 + ((u - 0.12) / 0.88) * TAU; q = [0.28 + Math.cos(a) * 0.17, 0.09 + Math.sin(a) * 0.15] } }
  const p = W(q); return [p[0], p[1], 1.7]
}
const kidsSeed = Array.from({ length: N }, (_, i) => i / (N - 1))

type Shape = (t: number, i: number, c: Ctx) => Pt | [number, number, number]
const flat = (t: number, c: Ctx, y = 0): Pt => [lerp(-c.asp * 1.04, c.asp * 1.04, t), y]
export const SHAPES: Record<WorldName, Shape> = {
  groove: (t, _i, c) => flat(t, c),
  home: (_t, i, c) => { const s = Math.max(1, 1.25 / c.asp); return [skyline[i][0] * c.asp * s * 1.02, (skyline[i][1] + 0.02) * Math.min(1.25, 0.6 + c.asp * 0.42) - c.P * 0.06 - 0.3] },
  kids: (_t, i, c) => { const t = kidsSeed[i], a = t * TAU * 9 + c.time * 0.25, e = Math.sin(t * Math.PI); return [lerp(-c.asp * 1.05, c.asp * 1.05, t) + Math.sin(a) * 0.15 * e, -0.58 + t * 0.22 + (1 - Math.cos(a)) * 0.13 * e * (0.7 + 0.3 * Math.sin(t * 17)) + c.P * 0.2] },
  // up one lip of the slide, across the bottom, back down the other. Later, the way a leaf falls.
  bsp: (t, _i, c) => {
    if (ride.P > 0.82) { const k = ss(0.9, 1, ride.P), y = lerp(1.08, -1.08, t); return [c.asp * 0.72 + Math.sin(t * 15 + c.time * 0.35) * (0.05 + 0.13 * Math.sin(t * Math.PI)) * Math.min(1, c.asp), y + Math.cos(t * 30 + c.time * 0.7) * 0.05, 1 + k * 0.2] }
    const far = Math.max(0.5, Math.min(15, END - ride.s)), side = t < 0.5 ? -1 : 1, u = 1 - Math.abs(t * 2 - 1), y0 = -1.5, y1 = ride.hz - H / far
    const y = lerp(y0, y1, u), z = H / Math.max(0.02, ride.hz - y), x = (side * 1.075 * Math.min(1, (1 - u) * 60) + lateral(ride.s + z)) / z, a = ride.roll, C = Math.cos(a), S = Math.sin(a)
    return [C * x - S * y, S * x + C * y, Math.min(2.6, Math.max(0.35, 2 / z))]
  },
  macadelic: (t, _i, c) => { const a = t * TAU * 4, k = 7 / 4 + Math.sin(c.time * 0.05) * 0.012, r = (0.42 + 0.4 * Math.cos(a * k + c.time * 0.12)) * (1 + c.level * 0.3), s = c.P * 1.8; return [Math.cos(a + s) * r * Math.min(1.25, c.asp + 0.3), Math.sin(a + s) * r * 1.1] },
  movies: (t, _i, c) => {
    const [x, y, w, h] = c.anchor, l = x - w, r = x + w, b = y - h, T = y + h, m = 0.02
    if (w < 0.01) return flat(t, c, -0.64)
    if (t < 0.16) return [lerp(-c.asp * 1.04, l + w * 0.2, t / 0.16), b - 0.1]
    if (t > 0.84) return [lerp(r - w * 0.2, c.asp * 1.04, (t - 0.84) / 0.16), b - 0.1]
    const u = (t - 0.16) / 0.68, seg: Pt[] = [[l + w * 0.2, b - 0.1], [l + w * 0.24, b - m], [l - m, b - m], [l - m, T + m], [x - 0.02, T + m], [x - w * 0.42, T + 0.2], [x - 0.0, T + m], [x + w * 0.5, T + 0.24], [x + 0.02, T + m], [r + m, T + m], [r + m, b - m], [r - w * 0.24, b - m], [r - w * 0.2, b - 0.1]]
    let L = 0; const len: number[] = [0]; for (let i = 1; i < seg.length; i++) { L += Math.hypot(seg[i][0] - seg[i - 1][0], seg[i][1] - seg[i - 1][1]); len.push(L) }
    const s = u * L; let k = 0; while (k < seg.length - 2 && len[k + 1] < s) k++
    const v = (s - len[k]) / (len[k + 1] - len[k] || 1); return [lerp(seg[k][0], seg[k + 1][0], v), lerp(seg[k][1], seg[k + 1][1], v)]
  },
  studio: (t, _i, c) => { const e = Math.sin(t * Math.PI); return [lerp(-c.asp * 1.04, c.asp * 1.04, t), 0.86 - c.P * 0.1 + e * (Math.sin(t * 60 + c.time * 3) * 0.02 + Math.sin(t * 143 - c.time * 5) * 0.012) * (1 + c.level * 7)] },
  faces: (_t, i, c) => {
    const s = Math.min(0.92, c.asp * 0.9), n = Math.min(LOOKS.length - 1, c.P < 0.175 ? c.P / 0.175 : 1 + (c.P - 0.175) / 0.735 * 6), k = Math.min(LOOKS.length - 2, Math.floor(n)), m = ss(0.74, 1.04, n - k), a = LOOKS[k][i], b = LOOKS[k + 1][i], x = lerp(a[0], b[0], m), y = lerp(a[1], b[1], m)
    const w = Math.abs(x) > 0.75 ? 1 + (Math.abs(x) - 0.75) * 3 : 1, tired = 0.004 + 0.02 * ss(0.15, 0.6, c.P) * (1 - ss(0.75, 0.95, c.P)), sh = Math.sin(i * 0.9 + c.time * 5) * Math.sin(i * 0.37 - c.time * 3.1) * tired, wide = ss(0.8, 1.3, c.asp)
    return [(x + sh) * s * w + c.asp * 0.4 * wide, (y + sh) * s + lerp(0.38, 0.02, wide)]
  },
  goodam: (t, _i, c) => {
    const P = Math.min(1, Math.max(0, (c.P - 0.52) / 0.4)), y0 = -0.42, sy = lerp(-0.62, 0.62, ss(0, 0.8, P)), sx = 0.42 * c.asp, R = 0.27, u = (sy - y0) / R
    if (u >= 1) { const a = 0.36; if (t < a) return [lerp(-c.asp * 1.04, sx, t / a), y0]; if (t > 1 - a) return [lerp(sx, c.asp * 1.04, (t - 1 + a) / a), y0]; const v = (t - a) / (1 - 2 * a), up = Math.min(1, v * 6, (1 - v) * 6), th = -Math.PI / 2 - ((v - 1 / 6) / (4 / 6)) * TAU; if (up < 1) return [sx, lerp(y0, sy - R, up)]; return [sx + Math.cos(th) * R, sy + Math.sin(th) * R] }
    const half = u <= -1 ? 0 : Math.sqrt(1 - u * u) * R, a0 = Math.atan2(y0 - sy, -half), a1 = Math.atan2(y0 - sy, half), b = 0.3
    if (t < b) return [lerp(-c.asp * 1.04, sx - half, t / b), y0]; if (t > 1 - b) return [lerp(sx + half, c.asp * 1.04, (t - 1 + b) / b), y0]
    if (!half) return [sx, y0]
    let A0 = a0; if (A0 < a1) A0 += TAU; const th = lerp(A0, a1, (t - b) / (1 - 2 * b)); return [sx + Math.cos(th) * R, sy + Math.sin(th) * R]
  },
  divine: (t, _i, c) => { const e = Math.sin(t * Math.PI), x = lerp(-c.asp * 1.04, c.asp * 1.04, t), m = Math.exp(-((x - c.mouse[0]) ** 2) * 5) * 0.4; return [x, lerp(Math.sin(t * 8.5 + c.time * 0.35 + c.P * 4) * 0.36 * e, c.mouse[1], m) - 0.05] },
  swimming: (t, _i, c) => {
    const y = c.P < 0.5 ? 0.34 : -0.62, a: Pt = [lerp(-c.asp * 1.04, c.asp * 1.04, t), y + 0.034 * Math.sin(t * 13 * Math.min(1.4, c.asp) + c.time * 0.9) + 0.02 * Math.sin(t * 31 - c.time * 1.3)]
    const k = ss(0.07, 0.15, c.P) * (1 - ss(0.8, 0.88, c.P)); if (k <= 0) return a
    const b = crawl(t, c); return [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(1, b[2], k)]
  },
  wheel: (t, _i, c) => { const [x, y, w] = c.anchor, r = w > 0.01 ? w : 0.7, a = Math.PI + c.spin - t * TAU; return [x + Math.cos(a) * r, y + Math.sin(a) * r] },
  circles: (t, _i, c) => { const R = 0.62 * Math.min(1, c.asp * 0.95) * (1 + 0.012 * Math.sin(c.time * 0.55)), gap = 0.16 * (1 - ss(0.1, 0.75, c.P)), a = -0.9 - gap / 2 - t * (TAU - gap) - c.time * 0.03; return [c.asp * 0.34 + Math.cos(a) * R, -0.02 + Math.sin(a) * R + 0.01 * Math.sin(a * 5)] },
  balloonerism: (t, _i, c) => {
    const x = c.asp * 0.6 + 0.05 * Math.sin(c.time * 0.4), y = lerp(0.12, 0.34, c.P) + 0.035 * Math.sin(c.time * 0.6), r = Math.min(0.25, c.asp * 0.3), k = 0.42
    if (t < k) { const u = t / k; return [lerp(c.asp * 0.3, x, u) + Math.sin(u * 7 + c.time * 0.7) * 0.07 * Math.sin(u * Math.PI), lerp(-1.15, y - r * 1.34, u)] }
    const u = (t - k) / (1 - k), a = -Math.PI / 2 - u * TAU, sq = 1 + 0.34 * Math.max(0, -Math.sin(a)) ** 3; return [x + Math.cos(a) * r * (1 - 0.12 * Math.max(0, -Math.sin(a))), y + Math.sin(a) * r * sq]
  },
  table: (t, _i, c) => flat(t, c, -1.2),
  quiet: (t, _i, c) => { const e = Math.sin(t * Math.PI); return [lerp(-c.asp * 1.04, c.asp * 1.04, t), -0.06 + e * e * 0.075 * Math.sin(c.time * 0.55) + e * 0.01 * Math.sin(t * 20 + c.time * 0.5)] },
}
const h = (s: string): [number, number, number] => [parseInt(s.slice(1, 3), 16) / 255, parseInt(s.slice(3, 5), 16) / 255, parseInt(s.slice(5, 7), 16) / 255]
export const STYLE: Record<WorldName, (c: Ctx) => Style> = {
  groove: c => ({ color: h('#f3e7cf'), width: 2.6, alpha: ss(0.8, 0.97, c.P) }),
  home: () => ({ color: h('#ffce4f'), width: 2.6, alpha: 1 }),
  kids: () => ({ color: h('#1d2190'), width: 7, alpha: 1 }),
  bsp: () => ({ color: h('#fdf6e6'), width: 6, alpha: 1 - ss(0.768, 0.79, ride.P) + ss(0.86, 0.92, ride.P) }),
  macadelic: () => ({ color: h('#c9ff2e'), width: 3.2, alpha: 1 }),
  movies: () => ({ color: h('#d9e4ea'), width: 2.4, alpha: 0.95 }),
  studio: () => ({ color: h('#ffb37a'), width: 2.4, alpha: 1 }),
  faces: () => ({ color: h('#0c0c12'), width: 4.6, alpha: 1 }),
  goodam: c => { const k = ss(0.56, 0.76, c.P); return { color: [lerp(1, 0.78, k), lerp(0.85, 0.24, k), lerp(0.6, 0.1, k)], width: 3, alpha: 1 } },
  divine: () => ({ color: h('#ffe3cf'), width: 3.4, alpha: 1, twin: 1 }),
  swimming: () => ({ color: h('#d8fff5'), width: 3, alpha: 1 }),
  wheel: () => ({ color: h('#fff6e0'), width: 2.6, alpha: 1 }),
  circles: () => ({ color: h('#3b211a'), width: 5, alpha: 0.95 }),
  balloonerism: c => ({ color: h('#fff0d2'), width: 3.4, alpha: 1 - ss(0.14, 0.26, c.P) + ss(0.8, 0.92, c.P) }),
  table: () => ({ color: h('#f3e7cf'), width: 2, alpha: 0 }),
  quiet: () => ({ color: h('#ffd9a0'), width: 2.2, alpha: 0.95 }),
}
