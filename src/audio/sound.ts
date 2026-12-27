// The site's own sound: plucked strings and a small studio loop, synthesised here. None of it is his music.
// Also the "ear": an opt-in microphone so the line can react to whatever is really playing in the room.
let ctx: AudioContext | null = null, master: GainNode, an: AnalyserNode, send: GainNode
let wave = new Float32Array(1024), micWave = new Float32Array(1024)
let mic: { stream: MediaStream; node: MediaStreamAudioSourceNode; an: AnalyserNode } | null = null
export const sound = { strings: false, listening: false, level: 0, bass: 0, treble: 0, wave: null as Float32Array | null }
const subs = new Set<() => void>()
export const onSound = (f: () => void) => { subs.add(f); return () => { subs.delete(f) } }
const emit = () => subs.forEach(f => f())

export function audio() {
  if (!ctx) {
    ctx = new AudioContext()
    master = ctx.createGain(); master.gain.value = 0.5
    an = ctx.createAnalyser(); an.fftSize = 1024
    const comp = ctx.createDynamicsCompressor(); master.connect(comp); comp.connect(an); an.connect(ctx.destination)
    const len = ctx.sampleRate * 2.4, ir = ctx.createBuffer(2, len, ctx.sampleRate)
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3.2 }
    const rv = ctx.createConvolver(); rv.buffer = ir; send = ctx.createGain(); send.gain.value = 0.35; send.connect(rv); rv.connect(master)
  }
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}
export function setStrings(on: boolean) { sound.strings = on; if (on) { audio(); pluck(0.3, 0.5); setTimeout(() => pluck(0.55, 0.4), 140) } emit() }

const SCALE = [0, 2, 4, 7, 9]
const hz = (m: number) => 440 * 2 ** ((m - 69) / 12)
let lastPluck = 0
export function pluck(t: number, v = 0.5) {
  if (!sound.strings || !ctx || ctx.currentTime - lastPluck < 0.045) return
  lastPluck = ctx.currentTime
  const n = Math.floor(t * 15), m = 50 + 12 * Math.floor(n / 5) + SCALE[n % 5]
  karplus(hz(m), Math.min(0.5, v * 0.5), ctx.currentTime, 2.2)
}
const cache = new Map<string, AudioBuffer>()
function karplus(f: number, v: number, at: number, dur: number, bright = 0.5) {
  const c = ctx!, key = f.toFixed(1) + bright
  let b = cache.get(key)
  if (!b) {
    const sr = c.sampleRate, P = Math.round(sr / f), n = Math.floor(sr * dur); b = c.createBuffer(1, n, sr)
    const d = b.getChannelData(0); let lp = 0
    for (let i = 0; i < P; i++) { lp += ((Math.random() * 2 - 1) - lp) * bright; d[i] = lp }
    for (let i = P; i < n; i++) d[i] = 0.4985 * (d[i - P] + d[Math.max(0, i - P - 1)])
    cache.set(key, b)
  }
  const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; g.gain.setValueAtTime(v, at); g.gain.exponentialRampToValueAtTime(0.001, at + dur)
  s.connect(g); g.connect(master); g.connect(send); s.start(at)
}

// ---- the studio: every cable plugged in adds a part -------------------------------------------------
export type Part = 'bass' | 'keys' | 'drums' | 'strings' | 'bells' | 'hum' | 'tape' | 'guitar'
const parts = new Set<Part>(); let timer = 0, step = 0, next = 0
const CH = [[50, 57, 60, 65], [43, 55, 58, 65], [48, 55, 59, 64], [45, 55, 60, 64]]
const tone = (type: OscillatorType, f: number, v: number, at: number, a: number, d: number, cut = 1800) => {
  const c = ctx!, o = c.createOscillator(), g = c.createGain(), l = c.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = cut
  o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(v, at + a); g.gain.exponentialRampToValueAtTime(0.0008, at + a + d)
  o.connect(l); l.connect(g); g.connect(master); g.connect(send); o.start(at); o.stop(at + a + d + 0.05)
}
const hiss = (v: number, at: number, d: number, hp: number) => {
  const c = ctx!; let b = cache.get('n'); if (!b) { b = c.createBuffer(1, c.sampleRate, c.sampleRate); const x = b.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1; cache.set('n', b) }
  const s = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp; s.buffer = b; s.loop = true
  g.gain.setValueAtTime(v, at); g.gain.exponentialRampToValueAtTime(0.0005, at + d); s.connect(f); f.connect(g); g.connect(master); s.start(at, Math.random() * 0.5); s.stop(at + d + 0.02)
}
function tick() {
  const c = ctx!, S = 60 / 74 / 4
  while (next < c.currentTime + 0.2) {
    const b = step % 16, ch = CH[Math.floor(step / 16) % 4], at = next + (step % 2 ? S * 0.22 : 0)
    if (parts.has('drums')) { if (b === 0 || b === 7 || b === 10) { const o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(120, at); o.frequency.exponentialRampToValueAtTime(42, at + 0.12); g.gain.setValueAtTime(0.55, at); g.gain.exponentialRampToValueAtTime(0.001, at + 0.28); o.connect(g); g.connect(master); o.start(at); o.stop(at + 0.3) } if (b === 4 || b === 12) hiss(0.16, at + 0.012, 0.16, 1400); if (b % 2 === 0) hiss(0.035, at, 0.05, 7000) }
    if (parts.has('bass')) { const l: Record<number, number> = { 0: 0, 3: 12, 6: 7, 8: 0, 11: 10, 14: 5 }; if (b in l) tone('triangle', hz(ch[0] - 12 + l[b]), 0.32, at, 0.01, 0.32, 700) }
    if (parts.has('keys') && (b === 0 || b === 6)) ch.slice(1).forEach((m, i) => tone('sine', hz(m), 0.09, at + i * 0.012, 0.02, 1.3))
    if (parts.has('guitar') && [2, 5, 9, 13].includes(b)) karplus(hz(ch[1 + ((b * 7) % 3)] + 12), 0.2, at, 1.4, 0.35)
    if (parts.has('strings') && b === 0) ch.slice(1).forEach(m => { tone('sawtooth', hz(m) * 1.003, 0.022, at, 0.9, 2.3, 1300); tone('sawtooth', hz(m) * 0.997, 0.022, at, 0.9, 2.3, 1300) })
    if (parts.has('bells') && (step * 5) % 16 < 4) tone('sine', hz(ch[(step * 3) % 4] + 24), 0.045, at, 0.004, 1.2, 6000)
    if (parts.has('hum') && b === 8) { tone('triangle', hz(ch[2] + 12), 0.06, at, 0.25, 1.2, 900); tone('sine', hz(ch[3] + 12), 0.05, at + S * 3, 0.2, 1, 900) }
    if (parts.has('tape') && b % 4 === 0) hiss(0.02, at, S * 5, 500)
    next += S; step++
  }
}
export function setPart(p: Part, on: boolean) {
  if (on) { audio(); parts.add(p) } else parts.delete(p)
  if (parts.size && !timer) { next = ctx!.currentTime + 0.06; step = 0; timer = window.setInterval(tick, 50) }
  if (!parts.size && timer) { clearInterval(timer); timer = 0 }
}
export const stopParts = () => { parts.clear(); if (timer) { clearInterval(timer); timer = 0 } }

// ---- the ear ------------------------------------------------------------------------------------------
export async function setListening(on: boolean): Promise<string | null> {
  if (!on) { mic?.stream.getTracks().forEach(t => t.stop()); mic?.node.disconnect(); mic = null; sound.listening = false; emit(); return null }
  try {
    const c = audio(), stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } })
    const node = c.createMediaStreamSource(stream), a = c.createAnalyser(); a.fftSize = 1024; node.connect(a) // analysed only: never recorded, never sent, never played back
    mic = { stream, node, an: a }; sound.listening = true; emit(); return null
  } catch { sound.listening = false; emit(); return 'The browser did not allow the microphone, so the line will stay still.' }
}
const bins = new Uint8Array(512); let floor = 0.02
export function sampleSound() {
  let src: AnalyserNode | null = mic?.an ?? (timer || sound.strings ? an : null)
  if (!src) { sound.level *= 0.92; sound.wave = null; return }
  const buf = mic ? micWave : wave; src.getFloatTimeDomainData(buf); src.getByteFrequencyData(bins)
  let r = 0; for (let i = 0; i < buf.length; i += 2) r += buf[i] * buf[i]; r = Math.sqrt(r / (buf.length / 2))
  floor = Math.max(0.012, floor * 0.997, r); const lv = Math.min(1, r / Math.max(floor, 0.03))
  sound.level += (lv - sound.level) * (lv > sound.level ? 0.5 : 0.12)
  let b = 0, t = 0; for (let i = 1; i < 8; i++) b += bins[i]; for (let i = 60; i < 160; i++) t += bins[i]
  sound.bass = b / 7 / 255; sound.treble = t / 100 / 255; sound.wave = r > 0.0015 ? buf : null
}
