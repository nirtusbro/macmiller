import { useEffect, useRef, useState } from 'react'
import { gsap, Photo, PutOn, Track, useSite } from '../ui/shared'
import { H, heading, lateral, lateral1, progressAt, ride, riders, updateRide } from '../gl/ride'

// songs painted on the concrete, in the order you ride over them: track, words, note, distance down the hill
const SONGS: [number, string[], string, number][] = [
  [0, ['English', 'Lane'], 'Where the record opens, on a quiet street.', 6.2],
  [4, ['Frick Park', 'Market'], 'Named for a real shop on the edge of the park.', 9.7],
  [2, ['Party On', 'Fifth Ave.'], 'A long street through the middle of the city.', 13.2],
  [5, ['Smile', 'Back'], 'The highest-charting song here, without being a single.', 16.7],
  [1, ['Blue Slide', 'Park'], 'The playground itself.', 20.2],
  [15, ['One Last', 'Thing'], 'Bottom of the slide. Run back up.', 23.7],
]
const LEAD = 'In Frick Park, near the house he grew up in, there’s a slide made of cement and set straight into the hill. It was painted red once. Then it was painted blue, and that was that.'
const NAMED = 'He named his first album after it. No guest verses, his brother Miller on the cover art, one neighbourhood from end to end.'
const CHART = 'November 8, 2011. It sold 144,000 copies in a week and opened on top of the Billboard 200, the first independently distributed debut to do that since 1995.'
const CRITICS = 'Critics were cool on it, and some were cruel. He was nineteen. He took it in, and then he went and got better at everything.'
const clamp = (v: number) => Math.min(1, Math.max(0, v)), ss = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }

/** Your own two feet, on somebody's flattened box. */
const Feet = () => <svg className="feet" viewBox="0 0 620 360" aria-hidden="true">
  <path className="sh" d="M96 372 150 104Q152 92 168 91L456 88Q470 88 474 100L540 372Z" />
  <path d="M84 366 140 98Q143 86 158 85L452 82Q466 82 470 94L532 366Z" fill="#c39257" />
  <path d="M158 85 452 82Q466 82 470 94L474 112Q462 96 440 98L170 101Q148 100 136 116L140 98Q143 86 158 85Z" fill="#dcae70" />
  <path d="M136 116Q148 100 170 101L440 98Q462 96 474 112" fill="none" stroke="#8d6233" strokeWidth="3" />
  <path d="M302 100 306 366" stroke="#a57740" strokeWidth="3" fill="none" /><path d="M118 214 502 208" stroke="#b58549" strokeWidth="2" fill="none" />
  <g fill="none" stroke="#7a4f28" strokeWidth="5" strokeLinecap="round" opacity=".75"><path d="M380 292l0-34m-10 10 10-10 10 10M408 292l0-34m-10 10 10-10 10 10M370 300h48" /></g>
  {[0, 1].map(i => <g key={i} className={'shoe s' + i} transform={i ? 'translate(620 0) scale(-1 1)' : undefined}>
    <path className="sh" d="M212 372C204 300 196 232 190 168 186 112 208 74 246 76 286 78 300 118 296 172 292 236 296 300 300 372Z" />
    <path d="M200 366C196 300 184 226 180 164 176 108 200 66 240 68 280 70 294 112 290 168 286 230 288 300 290 366Z" fill="#f4eedd" />
    <path d="M206 366C202 300 192 226 189 166 187 126 200 98 238 98 274 98 284 126 281 166 278 226 280 300 282 366Z" fill="#c8321d" />
    <path d="M190 150C190 104 206 78 239 79 272 80 284 106 281 150 262 132 210 132 190 150Z" fill="#f4eedd" /><path d="M198 122Q238 106 274 122" fill="none" stroke="#cfc6ae" strokeWidth="3" />
    <path d="M214 168Q238 154 260 168L264 300H210Z" fill="#a52615" />
    <g stroke="#f4eedd" strokeWidth="7" strokeLinecap="round" fill="none"><path d="M206 176 264 190M264 174 206 192M205 206 266 220M266 204 205 222M205 236 267 250M267 234 205 252" /><path d="M236 180C214 150 196 166 208 182M238 180C262 148 280 164 266 182" strokeWidth="5" /></g>
    <path d="M178 372C180 330 186 300 196 276 224 262 258 262 280 274 292 304 300 336 306 372Z" fill="#2c4a7c" /><path d="M192 288C222 272 260 272 284 286" fill="none" stroke="#7f9cc9" strokeWidth="4" strokeDasharray="7 6" /><path d="M196 276C224 262 258 262 280 274L284 290C258 276 220 276 191 292Z" fill="#3a5c94" />
  </g>)}
</svg>

function Ride({ again }: { again: () => void }) {
  const ref = useRef<HTMLDivElement>(null), { engine, go } = useSite()
  useEffect(() => {
    const el = ref.current!, sec = el.closest('section')!, q = <T extends HTMLElement>(s: string) => [...el.querySelectorAll<T>(s)]
    const tilt = q('.tiltbox')[0], big = q('.big')[0], feet = el.querySelector<SVGSVGElement>('.feet')!, land = q('.land')[0], hint = q('.hint')[0]
    const words = q<HTMLElement>('.paint'), signs = q<HTMLElement>('.sign')
    const heading0 = 0.357 + 0.258 * Math.cos(1)
    // on a phone there's no room beside the slide, so the signs take turns at the top, each one waiting for the last
    const turn = new Map<HTMLElement, [number, number]>(); let free = 0
    ;[...signs].sort((a, b) => Number(a.dataset.z) - Number(b.dataset.z)).forEach(g => { const Z = Number(g.dataset.z); turn.set(g, [Math.max(Z - 3.9, free), Z - 0.9]); free = Z - 0.9 })
    let W = 0, V = 0, small = false, size: [number, number][] = []
    const measure = () => { W = el.offsetWidth; V = el.offsetHeight; small = W < 760; size = words.map(w => [w.offsetWidth, w.offsetHeight]) }
    const draw = () => {
      const r = ride, gone = ss(0.78, 0.8, r.P)
      tilt.style.transform = `rotate(${-r.roll}rad)`
      const up = ss(0.02, 0.16, r.P / 0.8); big.style.transform = `translate3d(${(heading0 - heading()) * 0.2 * V}px,${-up * V * 0.62}px,0)`; big.style.opacity = String(1 - ss(0.1, 0.17, r.P / 0.8))
      hint.style.opacity = String(ss(0, 0.01, r.P) * (1 - ss(0.05, 0.08, r.P)))
      // paint: a flat rectangle on the slide, put through the same lens as the slide itself
      words.forEach((w, i) => {
        const Z = Number(w.dataset.z), [ew, eh] = size[i], wide = small ? 1.36 : 1.62, long = wide * eh / ew * 1.25, far = Z + long / 2, near = Z - long / 2
        const seen = far - r.s > 0.5 && near - r.s < 9 && !gone; w.style.visibility = ''; w.style.opacity = seen ? String(1 - ss(6.5, 9, near - r.s)) : '0'; w.style.pointerEvents = seen ? 'auto' : 'none'; if (!seen) return
        const L0 = lateral(Z), L1 = lateral1(Z), z0 = far - r.s, zy = -long / eh, xx = wide / ew, h = V / 2
        const X0 = -wide / 2 + L0 + L1 * (far - Z), Xy = L1 * zy, k = 1 / z0
        const a = [h * xx * k, 0, 0, 0, (W / 2 * zy + h * Xy) * k, h * (1 - r.hz) * zy * k, 0, zy * k, 0, 0, 1, 0, (W / 2 * z0 + h * X0) * k, (h * (1 - r.hz) * z0 + h * H) * k, 0, 1]
        w.style.transform = `matrix3d(${a.map(v => v.toFixed(8)).join()})`
      })
      signs.forEach(g => {
        const Z = Number(g.dataset.z), z = Z - r.s
        if (small) { const [a, b] = turn.get(g)!, o = gone || r.P < 0.03 ? 0 : ss(a, a + 0.25, r.s) * (1 - ss(b - 0.25, b, r.s)); g.style.transform = ''; g.style.opacity = String(o); g.style.pointerEvents = o > 0.5 ? 'auto' : 'none'; return }
        const seen = z > 0.62 && z < 9 && !gone; g.style.opacity = seen ? String(1 - ss(7, 9, z)) : '0'; g.style.pointerEvents = seen && z < 3 ? 'auto' : 'none'; if (!seen) return
        const x = (Number(g.dataset.x) + lateral(Z)) / z, y = r.hz - H / z, k = Math.pow(1.5 / z, 0.62) * Math.min(1.15, V / 860)
        g.style.transform = `translate3d(${W / 2 + x * V / 2}px,${V / 2 - y * V / 2}px,0) translate(-50%,-100%) scale(${k})`; g.style.zIndex = String(Math.round(100 - z * 10))
      })
      const off = ss(0.775, 0.8, r.P), b = Math.sin(r.s * 11) * 3 * r.v
      feet.style.transform = `translate(-50%,${off * 110 + (1 - ss(0, 0.03, r.P)) * 34}%) translate(${(r.x * 26).toFixed(2)}vh,${b.toFixed(2)}px) rotate(${(r.x * 16 + r.roll * 30).toFixed(2)}deg)`; feet.style.visibility = off === 1 ? 'hidden' : 'visible'
      const l = ss(0.862, 0.91, r.P); land.style.opacity = String(l); land.style.visibility = l < 0.02 ? 'hidden' : 'visible'; land.style.transform = `translate3d(0,${(1 - l) * 40}px,0)`
    }
    measure(); draw(); riders.add(draw); const ro = new ResizeObserver(() => { measure(); draw() }); ro.observe(el); void document.fonts.ready.then(() => { measure(); draw() })
    // reaching a song by keyboard rides you to it
    const focus = (e: FocusEvent) => { const w = (e.target as HTMLElement).closest<HTMLElement>('.paint'); if (w && (e.target as HTMLElement).matches(':focus-visible')) scrollTo(0, sec.offsetTop + progressAt(Number(w.dataset.z) - 1.9) * (sec.offsetHeight - innerHeight)) }
    el.addEventListener('focusin', focus)
    // without WebGL nothing else is steering, so the page drives itself
    const solo = () => { if (document.documentElement.classList.contains('no-gl')) { const b = sec.getBoundingClientRect(); if (b.top < innerHeight && b.bottom > 0) updateRide(clamp(-b.top / (sec.offsetHeight - innerHeight)), 0, 1 / 60, innerWidth / innerHeight, false) } }
    gsap.ticker.add(solo)
    return () => { riders.delete(draw); ro.disconnect(); el.removeEventListener('focusin', focus); gsap.ticker.remove(solo) }
  }, [])
  return <div className="stick hill" ref={ref}>
    <div className="tiltbox">
      <h2 className="big"><span>Blue</span> <span>Slide</span> <span>Park</span></h2>
      <div className="sign wide" data-x="-1.72" data-z="3.5"><p>{LEAD}</p></div>
      <div className="sign wide" data-x="1.75" data-z="4.9"><p>{NAMED}</p></div>
      <ol className="songs">{SONGS.map(([i, w, n, z], j) => <li key={i}>
        <div className="paint" data-z={z}><Track k="bsp" i={i}>{w.map(x => <span key={x}>{x} </span>)}</Track></div>
        <p className="sign note1" data-x={j % 2 ? 1.6 : -1.6} data-z={z + 0.35}><span>{n}</span></p></li>)}</ol>
      <div className="sign shot" data-x="2.3" data-z="11.5"><Photo k="govA" /></div>
    </div>
    <Feet />
    <p className="hint">Rub the paint: it’s still red under there. Then scroll, and hold on.</p>
    <div className="land"><p className="num">No.1</p><div className="slip"><p>{CHART}</p><p>{CRITICS}</p></div><div className="after1"><PutOn k="bsp" /><button className="again" onClick={again}>Run back up</button><button className="again" onClick={() => { engine.current?.repaint(); go('bsp') }}>Repaint the slide</button></div></div>
  </div>
}

export function Bsp() {
  const { engine, calm, go } = useSite(), [flat, setFlat] = useState(calm)
  useEffect(() => setFlat(calm), [calm])
  if (!flat) return <section data-world="bsp" id="bsp" className="bsp ridden"><Ride again={() => go('bsp', 2.6)} /></section>
  return <section data-world="bsp" id="bsp" className="bsp era">
    <header><h2 className="big"><span>Blue</span> <span>Slide</span> <span>Park</span></h2></header>
    <div className="rub"><p>Rub the slide. Under the blue paint, it’s still red.</p><button onClick={() => engine.current?.repaint()}>Repaint it</button></div>
    <div className="card a"><p className="lead">{LEAD}</p><p>{NAMED}</p><PutOn k="bsp" /></div>
    <div className="card b"><p className="num">No.1</p><p>{CHART}</p><p>{CRITICS}</p></div>
    <Photo k="govA" className="sun" />
    <ol className="steps">{SONGS.map(([i, , n]) => <li key={i}><Track k="bsp" i={i} /><span>{n}</span></li>)}</ol>
  </section>
}
