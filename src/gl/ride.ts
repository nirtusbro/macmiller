// Going down the Blue Slide. One camera, shared by the shader, the line and the lettering painted on the concrete.
// Units: the slide is 2 wide. Z runs down the hill, z is distance ahead of you. y on screen = hz - H / z.
export const H = 0.72, END = 27.4, MASK_W = 128, MASK_H = 2048, MASK_L = 30
const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
const bend = (Z: number) => 1.7 * Math.sin(Z * 0.21) + 0.6 * Math.sin(Z * 0.43 + 1)
const bend1 = (Z: number) => 0.357 * Math.cos(Z * 0.21) + 0.258 * Math.cos(Z * 0.43 + 1)
const RIDE = 0.8

export const ride = { P: 0, s: 0, hz: -0.3, gap: 0.42, x: 0, roll: 0, v: 0, cover: 0, land: 0, asp: 1.6, still: false }
export const riders = new Set<() => void>()

const along = (P: number) => { const u = Math.min(1, Math.max(0, P / RIDE)); return (END - 0.35) * (0.4 * u + 0.6 * u * u) }
/** The scroll progress at which you are at distance s. */
export const progressAt = (s: number) => { let a = 0, b = RIDE; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (along(m) < s) a = m; else b = m } return a }

export function updateRide(P: number, steer: number, dt: number, asp: number, still: boolean) {
  const r = ride, u = Math.min(1, P / RIDE), was = r.s
  r.P = P; r.asp = asp; r.still = still; r.s = still ? 0 : along(P)
  const v = still || dt <= 0 ? 0 : Math.min(1, Math.abs(r.s - was) / dt / 9); r.v += (v - r.v) * 0.12
  const tip = ss(0.035, 0.17, u), out = ss(0.88, 1, u)
  r.hz = still ? -0.1 : -0.3 + tip * 0.74 - out * 0.26 + Math.sin(r.s * 9) * 0.005 * r.v
  r.gap = 0.44 - tip * 0.1 - out * 0.2
  const want = still ? 0 : Math.max(-0.42, Math.min(0.42, steer * 0.5)) * tip
  r.x += (want - r.x) * (still ? 1 : 0.08)
  r.roll = still ? 0 : (Math.sin(r.s * 0.21) * 0.055 + Math.sin(r.s * 0.43 + 1) * 0.03) * tip * (1 - out) - r.x * 0.07
  r.cover = still ? 0 : ss(0.775, 0.812, P) * (1 - ss(0.832, 0.925, P)); r.land = !still && P > 0.822 ? 1 : 0
  riders.forEach(f => f())
}
/** Sideways shift of the slide, at Z, as seen from where you sit. */
export const lateral = (Z: number) => bend(Z) - bend(ride.s) - bend1(ride.s) * (Z - ride.s) - ride.x
export const lateral1 = (Z: number) => bend1(Z) - bend1(ride.s)
export const heading = () => bend1(ride.s)
/** Slide coordinates to the screen (y up, -1..1) before the camera's roll. */
export const project = (X: number, Z: number): [number, number] => { const z = Math.max(0.05, Z - ride.s); return [(X + lateral(Z)) / z, ride.hz - H / z] }
/** Screen to slide coordinates, or null when the pointer is above the slope. */
export const unproject = (x: number, y: number): [number, number] | null => {
  const c = Math.cos(ride.roll), s = Math.sin(ride.roll), px = c * x + s * y, py = c * y - s * x
  if (py > ride.hz - 0.03 || ride.land) return null
  const z = H / (ride.hz - py), Z = ride.s + z; return [px * z - lateral(Z), Z]
}

export const RIDE_GLSL = /* glsl */ `
uniform vec4 uRide, uRide2; // s, hz, x, roll / speed, gap, landed, leaves
#define CAMH ${H}
#define SLIDE_END ${END.toFixed(2)}
float bend(float Z){return 1.7*sin(Z*.21)+.6*sin(Z*.43+1.);}
float bend1(float Z){return .357*cos(Z*.21)+.258*cos(Z*.43+1.);}
float lateral(float Z){float s=uRide.x;return bend(Z)-bend(s)-bend1(s)*(Z-s)-uRide.z;}
`
