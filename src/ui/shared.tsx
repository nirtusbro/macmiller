import { createContext, useContext, useEffect, useRef, type CSSProperties, type ReactNode, type RefObject } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'
import { Draggable } from 'gsap/Draggable'
import { InertiaPlugin } from 'gsap/InertiaPlugin'
import type { Engine } from '../gl/engine'
import { album, isOn, play, usePlayer } from '../audio/player'
gsap.registerPlugin(ScrollTrigger, SplitText, Draggable, InertiaPlugin)
export { gsap, ScrollTrigger, SplitText, Draggable }

export const Site = createContext<{ calm: boolean; engine: RefObject<Engine | null>; go: (id: string, slow?: number) => void }>(null!)
export const useSite = () => useContext(Site)

/** Run GSAP inside a section; everything is reverted on unmount or when motion preference changes. */
export function useMotion<T extends HTMLElement>(fn: (el: T, calm: boolean) => void | (() => void)) {
  const ref = useRef<T>(null), { calm } = useSite()
  useEffect(() => { let c: void | (() => void); const x = gsap.context(() => { c = fn(ref.current!, calm) }, ref.current!); return () => { if (c) c(); x.revert() } }, [calm])
  return ref
}

export const LETTERS = [
  { ch: 'M', id: 'kids', name: 'K.I.D.S.', f: 'bowlby' }, { ch: 'a', id: 'bsp', name: 'Blue Slide Park', f: 'bagel' }, { ch: 'c', id: 'macadelic', name: 'Macadelic', f: 'climate' },
  { ch: 'M', id: 'movies', name: 'Watching Movies with the Sound Off', f: 'sixcaps' }, { ch: 'ı', id: 'faces', name: 'Faces', f: 'apple' }, { ch: 'l', id: 'goodam', name: 'GO:OD AM', f: 'fraktur' },
  { ch: 'l', id: 'divine', name: 'The Divine Feminine', f: 'bodoni' }, { ch: 'e', id: 'swimming', name: 'Swimming', f: 'anybody' }, { ch: 'r', id: 'circles', name: 'Circles', f: 'capra' },
] as const
export const DOT = { id: 'balloonerism', name: 'Balloonerism' }
const Balloon = () => <svg viewBox="0 0 40 74" aria-hidden="true"><path d="M20 3c10 0 16 8 16 17 0 10-8 18-16 21C12 38 4 30 4 20 4 11 10 3 20 3Z" fill="currentColor" /><path d="m16.500 45 3.500-4.500 3.500 4.500Z" fill="currentColor" /><path d="M20 45c-4 9 5 14 0 27" fill="none" stroke="currentColor" strokeWidth="1.800" strokeLinecap="round" /></svg>
export function Letters({ nav, current, onPick }: { nav?: boolean; current?: string; onPick?: (id: string) => void }) {
  const cell = (l: (typeof LETTERS)[number]) => {
    const inner = l.f === 'apple' ? <span className="g f-pen"><svg viewBox="0 0 34 100" aria-hidden="true"><path d="M5 45C10 39 17 35 18 41L15 80C15 93 24 93 31 83" /></svg></span> : <span className={'g f-' + l.f}>{l.ch}</span>
    const dot = l.id === 'faces' && (nav
      ? <button className={'dot' + (current === DOT.id ? ' on' : '')} onClick={() => onPick!(DOT.id)} aria-label={DOT.name} data-tip={DOT.name}><Balloon /></button>
      : <span className="dot"><Balloon /></span>)
    return <span className={'l l-' + l.f} key={l.f}>{nav ? <button onClick={() => onPick!(l.id)} aria-label={l.name} data-tip={l.name} className={current === l.id ? 'on' : ''}>{inner}</button> : inner}{dot}</span>
  }
  return <span className={'letters' + (nav ? ' nav' : '')}><span className="w">{LETTERS.slice(0, 3).map(cell)}</span><span className="w">{LETTERS.slice(3).map(cell)}</span></span>
}

export function Track({ k, i, className = '', children, style }: { k: string; i: number; className?: string; children?: ReactNode; style?: CSSProperties }) {
  const p = usePlayer(), t = album(k).tracks[i], on = isOn(p, k, i)
  return <button style={style} className={'track ' + className + (on ? ' on' : '') + (on && p.playing ? ' playing' : '')} onClick={() => play(k, i)} aria-pressed={on && p.playing} aria-label={`${on && p.playing ? 'Pause' : 'Play'} ${t.t}`}>{children ?? t.t}</button>
}
export function PutOn({ k, children = 'Put the record on' }: { k: string; children?: ReactNode }) {
  const p = usePlayer(), on = p.key === k
  return <button className={'puton' + (on && p.playing ? ' playing' : '')} onClick={() => play(k, on ? p.index : 0)}><i aria-hidden="true" /><span>{on && p.playing ? 'Lift the needle' : children}</span></button>
}

export const PHOTOS = {
  toronto: { alt: 'Mac Miller in a varsity jacket, leaning over a front row of raised hands on a small stage in Toronto, 2010', by: 'The Come Up Show', lic: 'CC BY 2.0', url: 'https://commons.wikimedia.org/wiki/File:Mac_Miller_on_stage_-_Toronto.jpg', w: 1200, h: 797, cap: 'Toronto, October 2010' },
  govA: { alt: 'Mac Miller grinning and pointing out over the crowd at Governors Ball in New York, 2011', by: 'Bowman16', lic: 'CC BY-SA 3.0', url: 'https://commons.wikimedia.org/wiki/File:Mac_Miller_Governors_Ball.jpg', w: 1100, h: 1408, cap: 'Governors Ball, New York, June 2011' },
  wien: { alt: 'A dark crowd in Vienna facing a stage flooded with white light, 2012', by: 'Wikimedia Commons contributor', lic: 'CC BY-SA 3.0 DE', url: 'https://commons.wikimedia.org/wiki/File:Mac_Miller_in_Wien_2012.jpg', w: 1600, h: 1200, cap: 'Vienna, July 2012' },
  space: { alt: 'Mac Miller singing into a microphone with his eyes nearly closed, cap turned back, London, Ontario, 2013', by: 'The Come Up Show', lic: 'CC BY 2.0', url: 'https://commons.wikimedia.org/wiki/File:The_Space_Migration_Tour_London_Music_-_Mac_Miller.jpg', w: 1100, h: 1641, cap: 'Space Migration Tour, London Music Hall, September 2013' },
  s7: { alt: 'Mac Miller in round mirrored glasses, a white cap and a denim jacket, microphone in hand, 2017', by: 'Nicolas Völcker', lic: 'CC BY-SA 4.0', url: 'https://commons.wikimedia.org/wiki/File:Mac_Miller_(7)_%E2%80%93_splash!_Festival_20_(2017).jpg', w: 1500, h: 1003, cap: 'splash! Festival, Germany, July 2017' },
  lukas: { alt: 'Mac Miller at the edge of a stage in front of a vast crowd and an old mining excavator, 2017', by: 'Lukas Henkel', lic: 'CC BY-SA 4.0', url: 'https://commons.wikimedia.org/wiki/File:Mac_Miller_at_Splash!20_Festival.jpg', w: 1600, h: 1067, cap: 'splash! Festival, Germany, July 2017' },
} as const
export type PhotoKey = keyof typeof PHOTOS
export function Photo({ k, className = '', pos }: { k: PhotoKey; className?: string; pos?: string }) {
  const p = PHOTOS[k], { calm } = useSite(), ref = useRef<HTMLElement>(null)
  // a print coming up in the tray: paper first, then shadows, then everything
  useEffect(() => {
    if (calm) return
    const im = ref.current!.querySelector('img')!
    const t = gsap.fromTo(im, { filter: 'brightness(3.200) contrast(.300) sepia(.6)' }, { filter: 'brightness(1) contrast(1) sepia(0)', duration: 2.6, ease: 'power2.out', scrollTrigger: { trigger: ref.current, start: 'top 82%' } })
    return () => { t.scrollTrigger?.kill(); t.revert() }
  }, [calm])
  return <figure ref={ref} className={'photo ' + className}><div className="print"><img src={`${import.meta.env.BASE_URL}photos/${k}.webp`} width={p.w} height={p.h} alt={p.alt} loading="lazy" decoding="async" style={{ objectPosition: pos }} /></div><figcaption>{p.cap}. <a href={p.url} target="_blank" rel="noreferrer">{p.by}, {p.lic}</a></figcaption></figure>
}
