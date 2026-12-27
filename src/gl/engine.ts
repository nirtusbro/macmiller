import * as THREE from 'three'
import { VERT, COMPOSITE, worldShader, type WorldName } from './worlds'
import { SHAPES, STYLE, N, type Ctx, type Style } from './line'
import { MASK_H, MASK_L, MASK_W, ride, unproject, updateRide } from './ride'
import { sound, sampleSound, pluck } from '../audio/sound'
import { getPlayer } from '../audio/player'

const SEAM: Partial<Record<WorldName, number>> = { home: 0, kids: 1, bsp: 2, macadelic: 3, movies: 4, studio: 5, faces: 6, goodam: 7, divine: 8, swimming: 9, wheel: 10, circles: 0, balloonerism: 11, table: 6, quiet: 0, groove: 0 }
const GRAIN: Partial<Record<WorldName, number>> = { movies: 0.13, groove: 0.075, circles: 0.1, home: 0.1, faces: 0.05, bsp: 0.045, kids: 0.04 }
export const CHROME: Record<WorldName, 'light' | 'dark'> = { groove: 'light', home: 'light', kids: 'dark', bsp: 'dark', macadelic: 'light', movies: 'light', studio: 'light', faces: 'dark', goodam: 'dark', divine: 'light', swimming: 'light', wheel: 'light', circles: 'dark', balloonerism: 'light', table: 'light', quiet: 'light' }
const ease = (t: number) => t * t * (3 - 2 * t)

interface Sec { el: HTMLElement; world: WorldName; top: number; h: number; anchor: HTMLElement | null }
export class Engine {
  r: THREE.WebGLRenderer; cam = new THREE.Camera(); quad: THREE.Mesh; scene = new THREE.Scene(); lineScene = new THREE.Scene()
  mats = new Map<WorldName, THREE.ShaderMaterial>(); comp: THREE.ShaderMaterial; rt: THREE.WebGLRenderTarget[]
  secs: Sec[] = []; time = 0; last = 0; raf = 0; scale = 1; slow = 0; frames = 0; calm = false; dirty = true
  mouse = new THREE.Vector2(); mt = new THREE.Vector2(); spin = 0; spinV = 0.0; reveal = 0; wheelSpin = 0
  tex: THREE.Texture; maskC = document.createElement('canvas'); mask: THREE.CanvasTexture
  ribs: { mesh: THREE.Mesh; pos: Float32Array; mat: THREE.ShaderMaterial }[] = []
  pts = new Float32Array(N * 2); wid = new Float32Array(N).fill(1); disp = new Float32Array(N); vel = new Float32Array(N)
  onWorld: (w: WorldName) => void = () => {}; current: WorldName | null = null; onReveal: (v: number) => void = () => {}
  private pp: [number, number] | null = null; private down = false; private off: (() => void)[] = []

  constructor(public canvas: HTMLCanvasElement) {
    this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', alpha: false })
    this.r.autoClear = false
    this.tex = new THREE.TextureLoader().load(import.meta.env.BASE_URL + 'photos/portrait-map.webp',() => { this.dirty = true })
    this.tex.colorSpace = THREE.NoColorSpace; this.tex.minFilter = THREE.LinearFilter; this.tex.generateMipmaps = false
    this.maskC.width = MASK_W; this.maskC.height = MASK_H; this.repaint(false)
    this.mask = new THREE.CanvasTexture(this.maskC); this.mask.generateMipmaps = false; this.mask.minFilter = THREE.LinearFilter
    this.rt = [0, 1].map(() => new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false }))
    this.comp = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: COMPOSITE, depthTest: false, uniforms: { ...this.uni(), uA: { value: null }, uB: { value: null }, uMix: { value: 0 }, uKind: { value: 0 }, uGrain: { value: 0.07 }, uVig: { value: 0.4 } } })
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.comp); this.quad.frustumCulled = false; this.scene.add(this.quad)
    for (let k = 0; k < 2; k++) {
      const pos = new Float32Array(N * 2 * 3), side = new Float32Array(N * 2), idx: number[] = []
      for (let i = 0; i < N; i++) { side[i * 2] = -1; side[i * 2 + 1] = 1; if (i < N - 1) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2) }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); geo.setAttribute('side', new THREE.BufferAttribute(side, 1)); geo.setIndex(idx)
      const mat = new THREE.ShaderMaterial({ transparent: true, depthTest: false, side: THREE.DoubleSide, uniforms: { uC: { value: new THREE.Color() }, uAl: { value: 1 }, uW: { value: 3 } }, vertexShader: 'attribute float side;varying float s;void main(){s=side;gl_Position=vec4(position,1.);}', fragmentShader: 'precision highp float;varying float s;uniform vec3 uC;uniform float uAl,uW;void main(){float a=smoothstep(1.,1.-2.2/uW,abs(s));gl_FragColor=vec4(uC,a*uAl);}' })
      const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; this.lineScene.add(mesh); this.ribs.push({ mesh, pos, mat })
    }
    const on = <K extends keyof WindowEventMap>(e: K, f: (e: WindowEventMap[K]) => void) => { addEventListener(e, f, { passive: true }); this.off.push(() => removeEventListener(e, f)) }
    on('resize', () => this.resize()); on('pointermove', e => this.move(e)); on('scroll', () => { this.dirty = true })
    on('pointerdown', () => { this.down = true }); on('pointerup', () => { this.down = false })
    const lost = (e: Event) => { e.preventDefault(); document.documentElement.classList.add('no-gl') }
    const back = () => document.documentElement.classList.remove('no-gl')
    canvas.addEventListener('webglcontextlost', lost); canvas.addEventListener('webglcontextrestored', back)
    this.off.push(() => { canvas.removeEventListener('webglcontextlost', lost); canvas.removeEventListener('webglcontextrestored', back) })
    this.resize()
  }
  /** A fresh coat of blue. */
  repaint(show = true) { const g = this.maskC.getContext('2d')!; g.fillStyle = '#000'; g.fillRect(0, 0, MASK_W, MASK_H); if (show) { this.mask.needsUpdate = true; this.dirty = true } }
  // rub through the paint, from one spot on the slide to another
  scrape(a: [number, number], b: [number, number], w: number, k: number, cap: CanvasLineCap = 'round') {
    const g = this.maskC.getContext('2d')!, X = (v: number) => (v * 0.5 + 0.5) * MASK_W, Z = (v: number) => (v / MASK_L) * MASK_H
    g.strokeStyle = `rgba(255,255,255,${k})`; g.lineWidth = w * MASK_W / 2; g.lineCap = cap; g.beginPath(); g.moveTo(X(a[0]), Z(a[1])); g.lineTo(X(b[0]), Z(b[1])); g.stroke(); this.mask.needsUpdate = true
  }
  uni() { return { uRes: { value: new THREE.Vector2() }, uTime: { value: 0 }, uP: { value: 0 }, uMouse: { value: new THREE.Vector2() }, uAudio: { value: new THREE.Vector3() }, uDisc: { value: new THREE.Vector3() }, uAnchor: { value: new THREE.Vector4() }, uReveal: { value: 0 }, uSpin: { value: 0 }, uN: { value: 64 }, uTex: { value: this.tex }, uMask: { value: this.mask }, uRide: { value: new THREE.Vector4() }, uRide2: { value: new THREE.Vector4() } } }
  mat(w: WorldName) {
    let m = this.mats.get(w)
    if (!m) { m = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: worldShader(w), depthTest: false, uniforms: this.uni() }); this.mats.set(w, m) }
    return m
  }
  measure() {
    const y = scrollY
    this.secs = [...document.querySelectorAll<HTMLElement>('[data-world]')].map(el => { const b = el.getBoundingClientRect(); return { el, world: el.dataset.world as WorldName, top: b.top + y, h: b.height, anchor: el.querySelector<HTMLElement>('[data-anchor]') } })
    this.dirty = true
  }
  get asp() { return innerWidth / innerHeight }
  resize() {
    const w = innerWidth, h = innerHeight, d = Math.min(devicePixelRatio || 1, 1.75)
    this.r.setPixelRatio(d); this.r.setSize(w, h, false)
    const s = Math.min(d, 1.35) * this.scale
    this.rt.forEach(t => t.setSize(Math.max(2, Math.round(w * s)), Math.max(2, Math.round(h * s))))
    this.measure()
  }
  disc(): [number, number, number] { const a = this.asp; return a > 1.05 ? [a * 0.4, 0.0, 0.93] : [0, 0.3, Math.min(0.66, a * 1.02)] }
  move(e: PointerEvent) {
    const x = (e.clientX / innerWidth * 2 - 1) * this.asp, y = 1 - e.clientY / innerHeight * 2; this.mt.set(x, y); this.dirty = true
    if (this.pp) {
      const [px, py] = this.pp, sp = Math.hypot(x - px, y - py)
      if (this.current === 'groove' && this.down) { const [cx, cy] = this.disc(); let da = Math.atan2(y - cy, x - cx) - Math.atan2(py - cy, px - cx); if (da > Math.PI) da -= 6.2832; if (da < -Math.PI) da += 6.2832; this.spinV = da * 0.9 }
      if (this.current === 'bsp') { const a = unproject(px, py), b = unproject(x, y); if (a && b && Math.max(Math.abs(a[0]), Math.abs(b[0])) < 1.6 && b[1] - ride.s < 9) this.scrape(a, b, 0.24, 0.4) }
      if (sp > 0.004 && !this.calm) this.cross(px, py, x, y, sp)
    }
    this.pp = [x, y]
  }
  // did the pointer cross the string? then it rings.
  cross(ax: number, ay: number, bx: number, by: number, sp: number) {
    for (let i = 0; i < N - 2; i += 2) {
      const cx = this.pts[i * 2], cy = this.pts[i * 2 + 1], dx = this.pts[i * 2 + 4], dy = this.pts[i * 2 + 5]
      const d = (bx - ax) * (dy - cy) - (by - ay) * (dx - cx); if (Math.abs(d) < 1e-9) continue
      const u = ((cx - ax) * (dy - cy) - (cy - ay) * (dx - cx)) / d, v = ((cx - ax) * (by - ay) - (cy - ay) * (bx - ax)) / d
      if (u >= 0 && u <= 1 && v >= 0 && v <= 1) {
        const sg = Math.sign((bx - ax) * -(dy - cy) + (by - ay) * (dx - cx)) || 1, f = Math.min(0.075, 0.018 + sp * 0.35) * sg
        for (let k = -26; k <= 26; k++) { const q = i + k; if (q > 1 && q < N - 2) this.disp[q] += f * Math.exp(-(k * k) / 110) }
        pluck(i / N, Math.min(1, 0.3 + sp * 6)); return
      }
    }
  }
  start() { this.last = performance.now(); const f = (t: number) => { this.raf = requestAnimationFrame(f); this.frame(t) }; this.raf = requestAnimationFrame(f) }
  stop() { cancelAnimationFrame(this.raf); this.off.forEach(f => f()); this.r.dispose(); this.mats.forEach(m => m.dispose()); this.rt.forEach(t => t.dispose()) }
  P(s: Sec) { return Math.min(1, Math.max(0, (scrollY - s.top) / Math.max(1, s.h - innerHeight))) }
  frame(now: number) {
    const raw = now - this.last, dt = Math.min(0.05, raf0(raw)); this.last = now
    if (!this.secs.length) { this.measure(); if (!this.secs.length) return }
    if (this.calm) { this.reveal = 1; if (!this.dirty) return } else this.time += dt
    this.dirty = false
    if (!this.calm && document.visibilityState === 'visible' && raw < 200) { this.frames++; this.slow += raw; if (this.frames >= 45) { const a = this.slow / this.frames; if (a > 25 && this.scale > 0.45) { this.scale *= 0.8; this.resize() } this.frames = 0; this.slow = 0 } }
    this.mouse.lerp(this.mt, this.calm ? 1 : 0.07)
    sampleSound()
    const vh = innerHeight, y = scrollY
    let k = 0; for (let i = 0; i < this.secs.length; i++) if (y >= this.secs[i].top - vh * 0.94) k = i
    const B = this.secs[k], A = this.secs[Math.max(0, k - 1)]
    let mix = k === 0 ? 1 : Math.min(1, Math.max(0, (y - (B.top - vh * 0.94)) / (vh * 0.86)))
    const cur = mix > 0.5 ? B.world : A.world
    if (cur !== this.current) { this.current = cur; this.onWorld(cur) }
    if (this.reveal < 1 && this.tex.image) { this.reveal = Math.min(1, this.reveal + dt / 5.2); this.onReveal(this.reveal) }
    if (y > vh * 0.25) this.reveal = Math.min(1, this.reveal + dt * 0.8)
    const pl = getPlayer(); this.spinV += ((pl.playing ? 0.022 : 0.0042) - this.spinV) * 0.03; if (!this.calm) this.spin += this.spinV * dt * 60
    const hill = A.world === 'bsp' ? A : B.world === 'bsp' ? B : null
    if (hill) {
      const was = ride.s, x = ride.x; updateRide(this.P(hill), this.mouse.x / this.asp, dt, this.asp, this.calm)
      // the cardboard wears the paint down; go again and you'll see where you went
      if (ride.s > was + 0.002 && ride.s - was < 3 && was > 1.5) for (const o of [-0.3, 0.3]) this.scrape([x + o, was + 0.55], [ride.x + o, ride.s + 0.55], 0.07, 0.42, 'butt')
    }
    if (mix < 1) this.world(A, this.rt[0])
    this.world(B, this.rt[1])
    const u = this.comp.uniforms; this.set(u, B)
    u.uA.value = this.rt[0].texture; u.uB.value = this.rt[1].texture; u.uMix.value = ease(mix); u.uKind.value = this.calm ? 0 : SEAM[B.world] ?? 0
    const g = (w: WorldName) => GRAIN[w] ?? 0.06; u.uGrain.value = g(A.world) + (g(B.world) - g(A.world)) * mix
    this.quad.material = this.comp; this.r.setRenderTarget(null); this.r.render(this.scene, this.cam)
    this.line(A, B, ease(mix)); this.r.render(this.lineScene, this.cam)
  }
  anchor(s: Sec): [number, number, number, number] {
    if (!s.anchor) return [0, 0, 0, 0]
    const b = s.anchor.getBoundingClientRect(), h = innerHeight
    return [((b.left + b.width / 2) / h * 2) - this.asp, 1 - (b.top + b.height / 2) / h * 2, b.width / h, b.height / h]
  }
  set(u: Record<string, THREE.IUniform>, s: Sec) {
    const d = this.disc()
    u.uRes.value.set(this.rt[0].width, this.rt[0].height); u.uTime.value = this.calm ? 12 : this.time; u.uP.value = this.P(s); u.uMouse.value.copy(this.mouse)
    u.uAudio.value.set(sound.level, sound.bass, sound.treble); u.uDisc.value.set(...d); u.uAnchor.value.set(...this.anchor(s)); u.uReveal.value = this.reveal
    u.uRide.value.set(ride.s, ride.hz, ride.x, ride.roll); u.uRide2.value.set(ride.v, ride.gap, ride.land, ride.cover)
    u.uSpin.value = s.world === 'wheel' ? this.wheelSpin : this.spin; u.uN.value = this.asp > 1.05 ? 62 : 46
  }
  world(s: Sec, t: THREE.WebGLRenderTarget) { const m = this.mat(s.world); this.set(m.uniforms, s); this.quad.material = m; this.r.setRenderTarget(t); this.r.render(this.scene, this.cam) }
  line(A: Sec, B: Sec, mix: number) {
    const mk = (s: Sec): Ctx => ({ asp: this.asp, time: this.calm ? 12 : this.time, P: this.P(s), anchor: this.anchor(s), spin: this.wheelSpin, mouse: [this.mouse.x, this.mouse.y], level: sound.level, disc: this.disc() })
    const ca = mk(A), cb = mk(B), fa = SHAPES[A.world], fb = SHAPES[B.world], sa = STYLE[A.world](ca), sb = STYLE[B.world](cb)
    const { disp, vel, pts } = this
    if (!this.calm) for (let q = 0; q < 3; q++) { for (let i = 1; i < N - 1; i++) vel[i] = (vel[i] + (disp[i - 1] + disp[i + 1] - 2 * disp[i]) * 0.42) * 0.988; for (let i = 1; i < N - 1; i++) disp[i] = (disp[i] + vel[i]) * 0.9965 }
    const w = sound.wave, playing = getPlayer().playing && !w && !this.calm
    for (let i = 0; i < N; i++) {
      const t = i / (N - 1), b = fb(t, i, cb); let x = b[0], y = b[1], wd = b[2] ?? 1
      if (mix < 1) { const a = fa(t, i, ca); x = a[0] + (b[0] - a[0]) * mix; y = a[1] + (b[1] - a[1]) * mix; wd = (a[2] ?? 1) + (wd - (a[2] ?? 1)) * mix }
      this.wid[i] = wd
      pts[i * 2] = x; pts[i * 2 + 1] = y
    }
    const st = (k: keyof Style): number => ((sa[k] as number) ?? 0) + (((sb[k] as number) ?? 0) - ((sa[k] as number) ?? 0)) * mix
    const twin = st('twin'), sm = this.asp < 0.8 ? 0.75 : 1
    this.ribs.forEach((rb, n) => {
      rb.mesh.visible = n === 0 || twin > 0.01; if (!rb.mesh.visible) return
      const W = st('width') * sm + 1.4, hw = W / innerHeight, p = rb.pos
      const at = (i: number): [number, number] => { i = Math.min(N - 1, Math.max(0, i)); let y = pts[i * 2 + 1]; if (n) y = -y * 1.0 - 0.1; return [pts[i * 2], y] }
      for (let i = 0; i < N; i++) {
        const a = at(i - 1), c = at(i + 1), o = at(i); let tx = c[0] - a[0], ty = c[1] - a[1]; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l
        let d = disp[i] * (n ? -1 : 1); const e = Math.sin(i / (N - 1) * Math.PI)
        if (w) d += w[(i * 2) % 1024] * 0.55 * e * Math.min(1, 0.09 / (sound.level * 0.09 + 0.02)); else if (playing) d += Math.sin(i * 0.21 + this.time * 7) * Math.sin(this.time * 2.3 + i * 0.02) * 0.006 * e
        const x = o[0] - ty * d, y = o[1] + tx * d, nx = -ty * hw * this.wid[i], ny = tx * hw * this.wid[i], q = i * 6
        p[q] = (x - nx) / this.asp; p[q + 1] = y - ny; p[q + 2] = 0; p[q + 3] = (x + nx) / this.asp; p[q + 4] = y + ny; p[q + 5] = 0
      }
      rb.mesh.geometry.attributes.position.needsUpdate = true
      const c = [0, 1, 2].map(j => sa.color[j] + (sb.color[j] - sa.color[j]) * mix); rb.mat.uniforms.uC.value.setRGB(c[0], c[1], c[2], THREE.LinearSRGBColorSpace)
      rb.mat.uniforms.uAl.value = st('alpha') * (n ? twin * 0.85 : 1); rb.mat.uniforms.uW.value = W * this.r.getPixelRatio()
      if (n && twin) rb.mat.uniforms.uC.value.setRGB(1, 0.72, 0.42, THREE.LinearSRGBColorSpace)
    })
  }
}
const raf0 = (ms: number) => Math.max(0, ms) / 1000
