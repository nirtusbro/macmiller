import { useEffect, useRef, useState } from 'react'
import { mmss } from '../audio/player'
import { gsap, Photo, PutOn, ScrollTrigger, useMotion, useSite, type PhotoKey } from '../ui/shared'
import { Beat, turns, useScrub } from '../ui/scene'

// How the two records got made, as a loop. The first half happened while he was here to do it.
const RING: { h: string; b: string; k: 'swimming' | 'circles' }[] = [
  { k: 'swimming', h: 'A composer', b: 'Jon Brion writes music for films. They met through a friend who was trying to get sober.' },
  { k: 'swimming', h: 'A guitar', b: 'A shop owner told Brion he’d just sold Mac a Telecaster. Mac had seen Brion play one. Brion never let on.' },
  { k: 'swimming', h: 'Five or six songs', b: 'That’s what Mac played him the first night. Brion was floored.' },
  { k: 'swimming', h: 'Burbank', b: 'After that he’d drop by Brion’s studio, to record, or just to talk about politics.' },
  { k: 'swimming', h: 'Two piles', b: 'Some of it was rap and some of it was plain songs. So, two albums, each finishing the other.' },
  { k: 'circles', h: 'A chorus', b: '“Good News” didn’t have one. Brion changed the chords and Mac started singing it right there in the control room.' },
  { k: 'circles', h: 'An hour', b: 'The last time he came by, Brion was busy on a film. They talked for an hour and didn’t do any work.' },
  { k: 'circles', h: 'September', b: 'Eight or nine of the songs were already laid out.' },
  { k: 'circles', h: 'Three months', b: 'Brion couldn’t listen to them. Then the family rang, and asked him to see it through.' },
  { k: 'circles', h: 'Airplane mode', b: 'He put them on during a flight, with his phone off, where nobody could reach him. It flattened him. He said yes.' },
]
const NR = RING.length, TAU = Math.PI * 2
export function Wheel() {
  const { engine, calm } = useSite(), box = useRef<HTMLDivElement>(null), rot = useRef(0), vel = useRef(0), drag = useRef<number | null>(null), base = useRef(0), sc = useRef(0), [cur, setCur] = useState(0)
  const ref = useMotion<HTMLElement>((el, calm) => { ScrollTrigger.create({ trigger: el, start: 'top top', end: 'bottom bottom', onUpdate: s => { sc.current = calm ? 0 : s.progress * TAU } }) })
  const [cir, setCir] = useState(0)
  useEffect(() => {
    let raf = 0, last = -1, seen = false; const items = [...box.current!.querySelectorAll<HTMLElement>('.rt')]
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting }); io.observe(box.current!)
    const f = () => {
      raf = requestAnimationFrame(f); if (!seen) return
      if (drag.current === null) { base.current += vel.current; vel.current *= calm ? 0 : 0.955 }
      const want = base.current - sc.current; rot.current += (want - rot.current) * (calm ? 1 : 0.16)
      const r = rot.current, R = box.current!.offsetWidth / 2; if (engine.current) { engine.current.wheelSpin = -r - Math.PI / 2 + Math.PI / 2; if (Math.abs(want - r) > 0.0005) engine.current.dirty = true }
      const n = ((Math.round(-r / TAU * NR) % NR) + NR) % NR; if (n !== last) { last = n; setCur(n) }
      items.forEach((el, i) => { const a = r + i / NR * TAU - Math.PI / 2, d = Math.abs((((i / NR * TAU + r) % TAU) + TAU + Math.PI) % TAU - Math.PI); el.style.transform = `translate(${Math.cos(a) * R}px,${Math.sin(a) * R}px) translate(-50%,-50%) scale(${1 + Math.max(0, 0.5 - d) * 2.4})`; el.classList.toggle('near', d < 0.13) })
    }
    raf = requestAnimationFrame(f); return () => { cancelAnimationFrame(raf); io.disconnect() }
  }, [calm])
  const ang = (e: React.PointerEvent) => { const b = box.current!.getBoundingClientRect(); return Math.atan2(e.clientY - b.top - b.height / 2, e.clientX - b.left - b.width / 2) }
  const nudge = (d: number) => { base.current = (Math.round((base.current - sc.current) / TAU * NR) - d) / NR * TAU + sc.current; vel.current = 0; setCir(cir + 1) }
  const t = RING[cur]
  return <section ref={ref} data-world="wheel" id="wheel" className="wheel">
    <div className="stick">
      <div className="ring" ref={box} data-anchor tabIndex={0} role="slider" aria-label="How Swimming and Circles were made, as one loop" aria-valuemin={1} aria-valuemax={NR} aria-valuenow={cur + 1} aria-valuetext={`${t.h}. ${t.b}`}
        onKeyDown={e => { if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); nudge(1) } if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); nudge(-1) } }}
        onPointerDown={e => { if ((e.target as HTMLElement).closest('button')) return; e.currentTarget.setPointerCapture(e.pointerId); drag.current = ang(e); vel.current = 0 }}
        onPointerMove={e => { if (drag.current === null) return; const a = ang(e); let d = a - drag.current; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; drag.current = a; base.current += d; vel.current = d * 0.8 }}
        onPointerUp={() => { drag.current = null }} onPointerCancel={() => { drag.current = null }}>
        {RING.map((r, i) => <i key={i} className={'rt r-' + r.k} aria-hidden="true" />)}
        <div className="hub"><h2 className={'now r-' + t.k}>{t.h}</h2><p>{t.b}</p></div>
      </div>
      <p className="tell">Two records, one loop. Half of it’s under water and half of it isn’t. Turn it.</p>
      <div className="arrows"><button onClick={() => nudge(-1)} aria-label="Back round the loop">◂</button><button onClick={() => nudge(1)} aria-label="On round the loop">▸</button></div>
    </div>
  </section>
}

/** Draw one yourself. It won't close either. */
function Ring() {
  const cv = useRef<HTMLCanvasElement>(null), [said, setSaid] = useState(''), pts = useRef<[number, number][]>([]), kept = useRef<[number, number][][]>([]), down = useRef(false)
  const INK = ['#3b211a', '#a8492a', '#5d6b54', '#c78a35', '#7a3b2a']
  const paint = () => {
    const c = cv.current!, g = c.getContext('2d')!, d = Math.min(2, devicePixelRatio), w = c.clientWidth, h = c.clientHeight
    if (c.width !== Math.round(w * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d) }
    g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h); g.lineCap = g.lineJoin = 'round'
    ;[...kept.current, pts.current].forEach((q, i) => { if (q.length < 2) return; g.strokeStyle = INK[i % INK.length]; g.lineWidth = 7; g.beginPath(); g.moveTo(q[0][0] * w, q[0][1] * h); for (let j = 1; j < q.length - 1; j++) g.quadraticCurveTo(q[j][0] * w, q[j][1] * h, (q[j][0] + q[j + 1][0]) / 2 * w, (q[j][1] + q[j + 1][1]) / 2 * h); g.stroke() })
  }
  useEffect(() => { const ro = new ResizeObserver(paint); ro.observe(cv.current!); return () => ro.disconnect() }, [])
  const at = (e: React.PointerEvent): [number, number] => { const b = cv.current!.getBoundingClientRect(); return [(e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height] }
  const keep = () => {
    const q = pts.current, w = cv.current!.clientWidth, h = cv.current!.clientHeight; pts.current = []
    const xs = q.map(p => p[0] * w), ys = q.map(p => p[1] * h), size = Math.min(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys))
    if (q.length < 8 || size < 40) { paint(); setSaid('Bigger than that. All the way round.'); return }
    kept.current = [...kept.current, q].slice(-5); paint()
    const gap = Math.round(Math.hypot(xs[0] - xs[xs.length - 1], ys[0] - ys[ys.length - 1]))
    setSaid(gap < 5 ? 'It closed. Hardly anybody’s does.' : `Missed itself by ${gap} pixels. Leave it, it’s good.`)
  }
  const auto = () => { const c = cv.current!, w = c.clientWidth, h = c.clientHeight, R = Math.min(w, h) * (0.26 + Math.random() * 0.15), a0 = Math.random() * 6, k = 5.9 + Math.random() * 0.6, o = Math.random() * 6; pts.current = Array.from({ length: 70 }, (_, i) => { const a = a0 + i / 69 * k, r = R * (1 + 0.05 * Math.sin(a * 2 + o) + 0.02 * i / 69); return [0.5 + Math.cos(a) * r / w, 0.5 + Math.sin(a) * r / h] }); keep() }
  return <div className="ringer"><canvas ref={cv} aria-hidden="true" onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); down.current = true; pts.current = [at(e)]; setSaid('') }} onPointerMove={e => { if (!down.current) return; pts.current.push(at(e)); paint() }} onPointerUp={() => { if (down.current) { down.current = false; keep() } }} onPointerCancel={() => { down.current = false; pts.current = []; paint() }} />
    <p className="hand" role="status">{said || 'Draw a circle here, in one go.'}</p><button onClick={auto}>Draw one for me</button></div>
}
export function Circles() {
  const beats = useScrub<HTMLDivElement>(turns)
  return <section data-world="circles" id="circles" className="circles era">
    <h2 className="big">Circles</h2>
    <div className="slow" ref={beats}><div className="stick">
      <Beat>Brion had one rule, which was to change as little as he could. Most of the songs were already whole. He worked very slowly.</Beat>
      <Beat>When Mac first played him “Once a Day”, Brion went out and stood in the hallway and cried. Then he came back in and added nothing.</Beat>
      <Beat>One song is Arthur Lee’s, from 1972, about how everybody’s got to live. He wears it like an old coat that happened to fit.</Beat>
      <Beat>It isn’t a goodbye. He didn’t know it was one. There was meant to be a third album after this, all rap. It’s a man in his twenties getting used to himself, most days.</Beat>
      <Beat>His family told people about it in a short note, and it came out on January 17, 2020. It turned out to be the biggest week he ever had.</Beat>
    </div></div>
    <Ring /><PutOn k="circles" />
  </section>
}

const KEY = 'one-line-thoughts'
const ROOM: { h: string; b: string; d: string }[] = [
  { h: 'A tambourine', b: 'It’s the first thing you hear, and he’s the one playing it. He’s on the drums for three songs as well.', d: 'M50 26a24 24 0 1 0 .1 0M50 33a17 17 0 1 0 .1 0M30 38l-6-4M70 38l6-4M27 60l-7 3M73 60l7 3M50 74v7' },
  { h: 'One week', b: 'Most of it came out of jam sessions in the red room, around 2014. A song was usually done the day it was started.', d: 'M22 30H78V76H22ZM22 42H78M34 24V34M66 24V34M32 52h6M47 52h6M62 52h6M32 64h6M47 64h6M62 64h6' },
  { h: 'Thundercat', b: 'He brought his bass, and he was as silly as Mac was. He’s on eight of the songs.', d: 'M66 18 74 26M70 22 46 50C40 44 28 50 30 60 20 66 28 82 40 78 50 82 58 70 54 62 60 58 56 50 50 54M70 22 56 38' },
  { h: 'Daniel Johnston’s organ', b: 'A little chord organ that had belonged to the songwriter. SZA sings over it, years before most people knew her name.', d: 'M20 40H80V66H20ZM20 54H80M28 54V66M36 54V66M44 54V66M52 54V66M60 54V66M68 54V66M26 66V80M74 66V80M28 47h4M38 47h4M48 47h4M58 47h4' },
  { h: 'A magician', b: 'It’s what he’d wanted to be when he was small. He says so on here, in between the sounds of children playing.', d: 'M32 66H68M38 66V40H62V66M38 58H62M50 40C44 30 38 30 40 24M50 40C52 28 60 30 60 22M50 40V24M26 34l3 3M74 34l-3 3' },
  { h: 'A drawer', b: 'He took a few of the songs for Faces and never got back to the rest. He kept saying he wanted it out, though.', d: 'M24 28H76V78H24ZM24 44H76M16 48H70V64H16ZM40 56h8M46 36h8' },
  { h: 'A painting', b: 'In August 2018 the artist Alim Smith posted a painting of him with his face all bent out of shape. He told her he needed it. Another one of hers is the cover.', d: 'M22 24H78V78H22ZM50 32C62 32 64 46 58 54 54 60 46 60 42 54 36 46 38 32 50 32M50 58C44 64 56 68 50 76M44 44h2M55 42h2M45 51c4 3 7 2 10-1' },
  { h: 'A turtle', b: 'There’s a film that goes with it. Some kids follow the organ into the grown-up world. The turtle is time, and it’s right behind them.', d: 'M26 60C28 38 68 36 72 60ZM72 58C82 48 88 56 82 62L72 62M32 60 28 70M64 60 68 70M26 60 18 64M40 44 46 60M58 43 54 60M34 52H66' },
]
export function Balloonerism() {
  const [text, setText] = useState(''), [mine, setMine] = useState<string[]>(() => { try { return JSON.parse(localStorage.getItem(KEY) ?? '[]') } catch { return [] } }), sky = useRef<HTMLDivElement>(null), { calm } = useSite(), [said, setSaid] = useState('')
  const ref = useMotion<HTMLElement>((el, calm) => {
    if (calm) return
    el.querySelectorAll<HTMLElement>('.bl').forEach((b, i) => { gsap.to(b, { rotation: i % 2 ? 5 : -5, x: i % 2 ? 9 : -9, duration: 2.6 + (i % 4) * 0.7, yoyo: true, repeat: -1, ease: 'sine.inOut', transformOrigin: '50% 100%' }); gsap.from(b, { y: 260 + (i % 3) * 90, opacity: 0, ease: 'power2.out', scrollTrigger: { trigger: b, start: 'top 130%', end: 'top 60%', scrub: 0.8 } }) })
  })
  const letGo = (e: React.FormEvent) => {
    e.preventDefault(); const v = text.trim(); if (!v) return; const n = [...mine, v].slice(-12); setMine(n); setText(''); setSaid('It’s up there.'); try { localStorage.setItem(KEY, JSON.stringify(n)) } catch { /* private mode: it still floats, it just isn't kept */ }
    if (!calm) requestAnimationFrame(() => { const l = sky.current?.lastElementChild; if (l) gsap.fromTo(l, { y: innerHeight * 0.75, opacity: 1, scale: 1.5 }, { y: 0, opacity: 1, scale: 1, duration: 7, ease: 'sine.out' }) })
  }
  return <section ref={ref} data-world="balloonerism" id="balloonerism" className="balloonerism era">
    <div className="aloft" ref={sky} aria-label="Your balloons">{mine.map((m, i) => <span key={i + m} style={{ left: `${8 + ((i * 37) % 78)}%`, top: `${6 + ((i * 23) % 40)}%` }}>{m}</span>)}</div>
    <header><h2 className="big">Balloonerism</h2><p className="lead">It’s from the same red room as Faces, a few months earlier. It’s about wanting to be a kid again, by somebody who knows perfectly well he can’t.</p><p>He never got round to releasing it. His family did, on January 17, 2025, because he’d told them often enough that it mattered to him. This is what was in the room.</p><PutOn k="balloonerism" /></header>
    <div className="bunch">{ROOM.map((o, i) => <article key={o.h} className={'bl b' + (i % 5)}><svg viewBox="0 0 100 170" aria-hidden="true"><path d="M50 4C76 4 92 26 92 50 92 78 70 102 50 110 30 102 8 78 8 50 8 26 24 4 50 4Z" className="skin" /><path d="M41 118 50 108 59 118Z" className="skin" /><path d={o.d} className="inkd" /><path d="M20 34C24 22 32 14 42 12" className="hi" /><path d="M50 118C42 134 58 148 50 170" className="str" /></svg><div className="tag"><h3>{o.h}</h3><p>{o.b}</p></div></article>)}</div>
    <form onSubmit={letGo}><label htmlFor="th">Tie a thought to one and let it go</label><div><input id="th" value={text} maxLength={60} onChange={e => { setText(e.target.value); setSaid('') }} autoComplete="off" /><button disabled={!text.trim()}>Let go</button></div><p className="fine" role="status">{said || 'Only you can see it. It stays in this browser.'}</p></form>
  </section>
}

type Th = 'home' | 'hands' | 'friends' | 'laughs' | 'after'
const THREADS: Record<Th, string> = { home: 'Home', hands: 'Hands', friends: 'Friends', laughs: 'Laughs', after: 'Still going' }
interface Frag { t: string; y: string; b: string; th: Th[]; k?: PhotoKey; pos?: string }
const FR: Frag[] = [
  { t: 'A photographer and an architect', y: '1992', b: 'Karen Meyers and Mark McCormick have a second son in Point Breeze. The first one, Miller, will grow up to look after how the records look.', th: ['home', 'after'] },
  { t: 'Four instruments', y: 'age six', b: 'Piano, guitar, drums and bass, self-taught. Ten years later people would call him a rapper, which was true, and left out a lot.', th: ['hands', 'home'] },
  { t: 'The Ill Spoken', y: '2008', b: 'His first group was a duo with another Pittsburgh kid, Beedie. One mixtape together, and then they both went solo.', th: ['friends', 'home'] },
  { t: '', y: '2010', b: '', th: ['friends', 'laughs'], k: 'toronto' },
  { t: 'ID Labs', y: '2010', b: 'The studio where E. Dan and Big Jerm recorded him, and where Wiz Khalifa was already working. E. Dan was still mixing his records fifteen years on.', th: ['hands', 'friends', 'after'] },
  { t: 'Mac Miller Day', y: 'September 20, 2013', b: 'The mayor of Pittsburgh hands him a key to the city. It is not known what it opens.', th: ['home', 'laughs'] },
  { t: 'Lounge act', y: 'November 2012', b: 'In between two rap albums he releases an EP of soft jazz as Larry Lovestein, a man roughly fifty years older than himself.', th: ['laughs', 'hands'] },
  { t: '', y: '2013', b: '', th: ['hands'], k: 'space' },
  { t: 'Four hundred songs', y: '2012–13', b: 'His own estimate of what it took to get to sixteen.', th: ['hands', 'laughs'] },
  { t: 'Open door', y: '2012–15', b: 'Vince Staples, Earl Sweatshirt, Tyler, the Creator, Ab-Soul, ScHoolboy Q. The house in Studio City was a place where people got better at it together.', th: ['friends', 'hands'] },
  { t: 'Breakfast', y: '2015', b: 'He sells an album in a cereal box. There is a bowl.', th: ['laughs'] },
  { t: '', y: '2017', b: '', th: ['friends', 'laughs'], k: 's7', pos: '62% 40%' },
  { t: 'Tiny Desk', y: 'August 6, 2018', b: 'Three songs in an office. The band, Thundercat, and four string players who’d been sent the music a week earlier.', th: ['hands', 'friends'] },
  { t: 'Blue Slide Park', y: 'September 11, 2018', b: 'Thousands of people come to a playground with candles. The city’s Public Works crew has just given the slide a fresh coat.', th: ['home', 'after'] },
  { t: 'The Greek Theatre', y: 'October 31, 2018', b: 'Chance, SZA, Travis Scott, John Mayer and a long line of others play a benefit night in Los Angeles to start a fund in his name.', th: ['friends', 'after'] },
  { t: 'The Mac Miller Fund', y: 'now', b: 'Set up by his family at The Pittsburgh Foundation. It pays for young people to make music and art, much of it in the neighbourhoods around his.', th: ['after', 'home'] },
  { t: '', y: '2017', b: '', th: ['after'], k: 'lukas', pos: '75% 50%' },
]
export function Threads() {
  const [th, setTh] = useState<Th | null>(null), field = useRef<HTMLDivElement>(null), svg = useRef<SVGPathElement>(null), { calm } = useSite()
  const order = th ? FR.map((f, i) => ({ f, i })).filter(x => x.f.th.includes(th)).map(x => x.i) : FR.map((_, i) => i)
  useEffect(() => {
    const F = field.current!, els = [...F.querySelectorAll<HTMLElement>('.frag')], small = innerWidth < 760
    const lay = (jump: boolean) => {
      const W = F.offsetWidth, pos: Record<number, [number, number, number]> = {}; let H = 0
      if (small) { let y = 30; order.forEach((id, n) => { pos[id] = [n % 2 ? W - els[id].offsetWidth - 6 : 6, y, n % 2 ? 1.5 : -1.5]; y += els[id].offsetHeight + 44 }); H = y }
      else { const cols = Math.max(3, Math.min(5, Math.floor(W / 270))), h = Array(cols).fill(0).map((_, c) => [30, 130, 0, 100, 50][c]); const cw = W / cols
        order.forEach((id, n) => { const row = Math.floor(n / cols), c0 = n % cols, c = row % 2 ? cols - 1 - c0 : c0; const j = Math.sin(id * 12.9) * 0.5; pos[id] = [c * cw + (cw - els[id].offsetWidth) / 2 + j * 22, h[c], j * 7]; h[c] += els[id].offsetHeight + 56 }); H = Math.max(...h) }
      F.style.height = H + 40 + 'px'
      const string = () => {
        const pts = order.map(id => { const e = els[id], x = gsap.getProperty(e, 'x') as number, y = gsap.getProperty(e, 'y') as number; return [x + e.offsetWidth / 2, y + 9] })
        svg.current!.setAttribute('d', pts.map(([x, y], i) => { if (!i) return `M${x} ${y}`; const [a, b] = pts[i - 1], s = Math.min(90, Math.hypot(x - a, y - b) * 0.22); return `C${a + (x - a) * 0.33} ${b + (y - b) * 0.33 + s} ${a + (x - a) * 0.67} ${b + (y - b) * 0.67 + s} ${x} ${y}` }).join(''))
      }
      els.forEach((e, i) => { const q = pos[i]; const v = q ? { x: q[0], y: q[1], rotation: q[2], autoAlpha: 1, scale: 1 } : { autoAlpha: 0, scale: 0.86 }; if (jump || calm) gsap.set(e, v); else gsap.to(e, { ...v, duration: 1.15, ease: 'power3.inOut', delay: q ? order.indexOf(i) * 0.03 : 0 }) })
      if (jump || calm) string(); else { gsap.killTweensOf(svg.current); gsap.to(svg.current, { duration: 1.9, onUpdate: string, onComplete: () => { string(); ScrollTrigger.refresh() } }) }
    }
    lay(F.dataset.ready !== '1'); F.dataset.ready = '1'
    let w = innerWidth; const rs = () => { if (innerWidth !== w) { w = innerWidth; lay(true) } }; addEventListener('resize', rs); void document.fonts.ready.then(() => lay(true))
    return () => removeEventListener('resize', rs)
  }, [th, calm])
  return <section data-world="table" id="threads" className="threads">
    <header><h2>Pull a thread</h2><p>A life doesn’t happen in album order. Pick one, and the same days string themselves together another way.</p>
      <div role="group" aria-label="Threads">{(Object.keys(THREADS) as Th[]).map(k => <button key={k} aria-pressed={th === k} onClick={() => setTh(th === k ? null : k)}>{THREADS[k]}</button>)}<button aria-pressed={th === null} onClick={() => setTh(null)}>All of it</button></div></header>
    <div className="field" ref={field}>
      {FR.map((f, i) => <article key={i} className={'frag n' + (i % 4) + (f.k ? ' ph' : '')} aria-hidden={!order.includes(i)}><span className="pin" />{f.k ? <Photo k={f.k} pos={f.pos} /> : <><small>{f.y}</small><h3>{f.t}</h3><p>{f.b}</p></>}</article>)}
      <svg className="string" aria-hidden="true"><path ref={svg} /></svg>
    </div>
  </section>
}

export function Quiet() {
  const [still, setStill] = useState(false), [s, setS] = useState(0), room = useRef<HTMLDivElement>(null)
  useEffect(() => {
    let t = 0, iv = 0, at = 0, inView = false
    // the room is taller than the screen, so watch whether it covers the middle of the window
    const io = new IntersectionObserver(([e]) => { inView = e.isIntersecting; wake() }, { rootMargin: '-50% 0px -49% 0px' }); io.observe(room.current!)
    const wake = () => { clearTimeout(t); clearInterval(iv); setStill(false); document.documentElement.classList.remove('still'); t = window.setTimeout(() => { if (!inView || document.activeElement?.closest('dialog,input')) return; at = Date.now(); setS(0); setStill(true); document.documentElement.classList.add('still'); iv = window.setInterval(() => setS(Math.floor((Date.now() - at) / 1000)), 1000) }, 5000) }
    const E = ['pointermove', 'keydown', 'wheel', 'touchstart', 'scroll'] as const; E.forEach(e => addEventListener(e, wake, { passive: true })); wake()
    return () => { E.forEach(e => removeEventListener(e, wake)); clearTimeout(t); clearInterval(iv); io.disconnect(); document.documentElement.classList.remove('still') }
  }, [])
  return <section data-world="quiet" id="quiet" className={'quiet' + (still ? ' is' : '')}>
    <div className="room" ref={room}><div className="q"><h2>Nothing to do here</h2><p>Keep still for a moment. The page will too.</p></div>
    <p className="secs" aria-hidden={!still}>{still && s > 2 ? mmss(s) : ''}</p></div>
    <footer><p>If you’d like to do something with whatever you’re feeling, <a href="https://pittsburghfoundation.org/macmiller" target="_blank" rel="noreferrer">the Mac Miller Fund</a> puts instruments in young people’s hands.</p><p>If you’re the one having a hard time, talk to somebody tonight. In the US, call or text <a href="tel:988">988</a>. Elsewhere, <a href="https://findahelpline.com" target="_blank" rel="noreferrer">findahelpline.com</a> lists who to call.</p><p className="turn">Keep going. It comes round again.</p></footer>
  </section>
}
