import { useCallback, useEffect, useRef, useState } from 'react'
import Lenis from 'lenis'
import { Engine, CHROME } from './gl/engine'
import { gsap, ScrollTrigger, Site } from './ui/shared'
import { Chrome } from './ui/Chrome'
import { Dock, Shelf } from './ui/Dock'
import { Opening, Home, Kids, Macadelic, Movies } from './sections/early'
import { Bsp } from './sections/Slide'
import { Studio } from './sections/Studio'
import { Faces, GoodAm, Divine, Swimming } from './sections/mid'
import { Wheel, Circles, Balloonerism, Threads, Quiet } from './sections/late'

const saved = () => { try { return localStorage.getItem('one-line-calm') } catch { return null } }
export function App() {
  const [calm, setCalmS] = useState(() => { const s = saved(); return s ? s === '1' : matchMedia('(prefers-reduced-motion: reduce)').matches })
  const setCalm = (b: boolean) => { setCalmS(b); try { localStorage.setItem('one-line-calm', b ? '1' : '0') } catch { /* fine */ } }
  const cv = useRef<HTMLCanvasElement>(null), engine = useRef<Engine | null>(null), lenis = useRef<Lenis | null>(null), [world, setWorld] = useState('groove')
  useEffect(() => {
    let e: Engine
    try { e = new Engine(cv.current!) } catch {
      // no WebGL: flat colour worlds, but the lettering and the bar still follow along
      const root = document.documentElement; root.classList.add('no-gl')
      const seen = () => { const el = [...document.querySelectorAll<HTMLElement>('[data-world]')].find(s => s.getBoundingClientRect().bottom > innerHeight * 0.4); if (el && el.dataset.world !== root.dataset.now) { const w = el.dataset.world as keyof typeof CHROME; setWorld(w); root.dataset.chrome = CHROME[w]; root.dataset.now = w } }
      seen(); addEventListener('scroll', seen, { passive: true }); return () => removeEventListener('scroll', seen)
    }
    engine.current = e; e.onWorld = w => { setWorld(w); document.documentElement.dataset.chrome = CHROME[w]; document.documentElement.dataset.now = w }
    const ro = new ResizeObserver(() => e.measure()); ro.observe(document.body); void document.fonts.ready.then(() => { e.measure(); ScrollTrigger.refresh() }); e.start()
    if (import.meta.env.DEV) Object.assign(window, { __e: e, __j: async (id: string, off = 0) => { const y = document.getElementById(id)!.getBoundingClientRect().top + scrollY + off * innerHeight; scrollTo(0, y); for (let i = 0; i < 6; i++) await new Promise(r => setTimeout(r, 120)); e.reveal = 1; ScrollTrigger.update(); gsap.ticker.tick(); for (let i = 0; i < 8; i++) { e.time += 0.05; e.dirty = true; e.frame(performance.now()) } return Math.round(scrollY) } })
    return () => { ro.disconnect(); e.stop(); engine.current = null }
  }, [])
  useEffect(() => {
    document.documentElement.classList.toggle('calm', calm); if (engine.current) { engine.current.calm = calm; engine.current.dirty = true }
    if (calm) return
    const l = new Lenis({ lerp: 0.1, wheelMultiplier: 0.95 }); lenis.current = l; l.on('scroll', ScrollTrigger.update)
    // the last screen is the first screen: reaching the end lands you back at the beginning
    l.on('scroll', () => { if (l.limit > 4000 && l.scroll >= l.limit - 1 && l.direction === 1 && document.activeElement?.closest('footer') == null) l.scrollTo(0, { immediate: true, force: true }) })
    const t = (s: number) => l.raf(s * 1000); gsap.ticker.add(t); gsap.ticker.lagSmoothing(0)
    return () => { gsap.ticker.remove(t); l.destroy(); lenis.current = null }
  }, [calm])
  const go = useCallback((id: string, slow = 0) => {
    const el = document.getElementById(id); if (!el) return; const y = el.getBoundingClientRect().top + scrollY + 2
    // far jumps cut straight there, like dropping the needle on another track
    if (lenis.current && slow) lenis.current.scrollTo(y, { duration: slow })
    else if (lenis.current) { if (Math.abs(y - scrollY) > innerHeight * 6) { lenis.current.scrollTo(y - innerHeight * 0.9, { immediate: true, force: true }) } lenis.current.scrollTo(y, { duration: 1.5 }) } else scrollTo(0, y)
  }, [])
  return <Site.Provider value={{ calm, engine, go }}>
    <a className="skip" href="#home">Skip the opening</a>
    <canvas ref={cv} className="gl" aria-hidden="true" />
    <Chrome current={world} setCalm={setCalm} />
    <main><Opening /><Home /><Kids /><Bsp /><Macadelic /><Movies /><Studio /><Faces /><GoodAm /><Divine /><Swimming /><Wheel /><Circles /><Balloonerism /><Threads /><Quiet />{!calm && <Opening coda />}</main>
    <Dock /><Shelf />
  </Site.Provider>
}
