import { useEffect, useRef, type ReactNode } from 'react'
import { ScrollTrigger, useSite } from './shared'

export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x))
export const ss = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }

/** Run a scene off the scrollbar. Elements marked data-s are the ones it may style; they are wiped clean when motion is turned off. */
export function useScrub<T extends HTMLElement>(fn: (el: T, p: number) => void) {
  const ref = useRef<T>(null), { calm } = useSite(), f = useRef(fn); f.current = fn
  useEffect(() => {
    if (calm) return
    const el = ref.current!, run = (s: { progress: number }) => f.current(el, s.progress)
    const st = ScrollTrigger.create({ trigger: el, start: 'top top', end: 'bottom bottom', onUpdate: run, onRefresh: run }); run(st)
    return () => { st.kill(); el.querySelectorAll('[data-s]').forEach(e => e.removeAttribute('style')) }
  }, [calm])
  return ref
}
/** Scroll to a point inside a pinned scene, 0 to 1. */
export const seek = (el: HTMLElement, p: number) => scrollTo({ top: el.getBoundingClientRect().top + scrollY + p * (el.offsetHeight - innerHeight), behavior: 'instant' })

/** Beats of a story that take turns in the same spot. */
export function turns(el: HTMLElement, p: number, sel = '.beat') {
  const b = el.querySelectorAll<HTMLElement>(sel), n = b.length
  b.forEach((x, i) => {
    const u = p * n - i, o = (i ? ss(0, 0.17, u) : 1) * (i === n - 1 ? 1 : 1 - ss(0.88, 1, u))
    x.style.opacity = String(o); x.style.transform = `translateY(${((1 - ss(-0.05, 0.22, u)) * (i ? 40 : 0) - (i === n - 1 ? 0 : ss(0.84, 1.02, u) * 40)).toFixed(1)}px)`; x.style.pointerEvents = o > 0.5 ? 'auto' : 'none'
  })
}
export const Beat = ({ h, children }: { h?: string; children: ReactNode }) => <div className="beat" data-s>{h && <h3>{h}</h3>}<p>{children}</p></div>
