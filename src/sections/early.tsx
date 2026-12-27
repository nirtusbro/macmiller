import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Draggable, gsap, Letters, Photo, PutOn, SplitText, Track, useMotion, useSite } from '../ui/shared'
import { seek, ss, useScrub } from '../ui/scene'

export function Opening({ coda }: { coda?: boolean }) {
  const { calm } = useSite()
  const ref = useMotion<HTMLElement>((el, calm) => {
    if (calm || coda) return
    const L = el.querySelectorAll('.letters .l')
    if (scrollY < 40) gsap.from(L, { yPercent: 60, autoAlpha: 0, rotation: i => (i % 2 ? 9 : -7), duration: 1.5, stagger: 0.16, delay: 0.7, ease: 'expo.out', clearProps: 'all' })
    const w = el.querySelectorAll('.letters .w')
    gsap.timeline({ scrollTrigger: { trigger: el, start: 'top top', end: '55% top', scrub: 0.6 } })
      .to(w[0], { xPercent: -70, yPercent: 60, rotation: -8, opacity: 0, ease: 'power1.in' }, 0).to(w[1], { xPercent: 40, yPercent: 110, rotation: 6, opacity: 0, ease: 'power1.in' }, 0)
      .to(el.querySelectorAll('.lede,.cue'), { opacity: 0, y: -40, duration: 0.25 }, 0)
    gsap.timeline({ scrollTrigger: { trigger: el, start: '42% top', end: '78% top', scrub: 0.5 } }).fromTo(el.querySelector('.fall'), { opacity: 0, scale: 0.86 }, { opacity: 1, scale: 1 }).to(el.querySelector('.fall'), { opacity: 0, scale: 1.25 }, '+=.35')
  })
  return <section ref={ref} data-world="groove" id={coda ? 'coda' : 'opening'} className={'opening' + (coda ? ' coda' : '')} aria-hidden={coda || undefined} inert={coda || undefined}>
    <div className="stick">
      {coda ? <p className="h1"><Letters /></p> : <h1 className="h1" aria-label="Mac Miller"><Letters /></h1>}
      <div className="lede"><p>For Malcolm James McCormick of Point Breeze, Pittsburgh.</p><p>A record looks like hundreds of rings. Look closer. It’s one line, and it never lifts.</p></div>
      <p className="cue">{calm ? 'Scroll to begin' : 'Drag the record. Scroll to fall in.'}</p>
      {!coda && !calm && <p className="fall" aria-hidden="true">Follow it.</p>}
    </div>
  </section>
}

export function Home() {
  const ref = useMotion<HTMLElement>((el, calm) => {
    if (calm) return
    const s = new SplitText(el.querySelector('.say'), { type: 'words' })
    gsap.fromTo(s.words, { opacity: 0.13 }, { opacity: 1, stagger: 0.05, ease: 'none', scrollTrigger: { trigger: el, start: 'top 20%', end: '72% bottom', scrub: 0.4 } })
  })
  return <section ref={ref} data-world="home" id="home" className="home">
    <div className="stick"><p className="say">His mother took photographs. His father drew buildings. At five he was given a keyboard for Hanukkah, and by six he was teaching himself piano, guitar, drums and bass. Before he ever rapped, he wanted to be a singer. At fifteen he called himself EZ Mac and put out a mixtape. But the name came first, and the name was Malcolm.</p>
      <p className="hand">Pittsburgh, 1992 and on</p></div>
  </section>
}

const FLY: { c: string; top: string; h: string; b: string; i?: number }[] = [
  { c: 'fa', top: 'Missing', h: 'One athlete', b: 'Played every sport, went to every party. At fifteen he worked out that rap was a job, and stopped turning up.' },
  { c: 'fb', top: 'Room to let', h: 'Attic', b: 'His summers went on a laptop, or shut in an attic studio with his friends.' },
  { c: 'fc', top: 'Attendance', h: 'Senior Skip Day', b: 'Seven of the songs got their own video. The internet did what the radio wouldn’t.', i: 4 },
  { c: 'fd', top: 'Found', h: 'On Myspace', b: 'Big Jerm, an engineer at ID Labs, came across him there in 2009. A year on, E. Dan, whose studio it was, had noticed too.' },
  { c: 'fe', top: 'Offers', h: 'No thanks', b: 'Other labels were asking. He picked Rostrum because it was in town, and because Wiz Khalifa was on it.' },
  { c: 'ff', top: 'Now showing', h: 'Kids, 1995', b: 'The title’s from the film. He cut pieces of it in between the songs.' },
]
export function Kids() {
  const ref = useMotion<HTMLElement>((el, calm) => {
    const wall = el.querySelector<HTMLElement>('.wall')!
    // set up dragging first: its limits are measured now, before the entrance scales the flyers up
    const d = matchMedia('(min-width:760px)').matches ? Draggable.create(el.querySelectorAll('.fly'), { bounds: wall, edgeResistance: 0.8, allowContextMenu: true, dragClickables: true, onDragStart() { gsap.to(this.target, { scale: 1.05, duration: 0.2 }) }, onDragEnd() { gsap.to(this.target, { scale: 1, duration: 0.3 }) } }) : []
    if (!calm) {
      gsap.from(el.querySelectorAll('.big span'), { yPercent: -140, rotation: () => gsap.utils.random(-40, 40), stagger: 0.09, duration: 1, ease: 'bounce.out', scrollTrigger: { trigger: el, start: 'top 25%' } })
      gsap.from(el.querySelectorAll('.fly'), { scale: 1.5, opacity: 0, rotation: '+=16', stagger: 0.12, duration: 0.45, ease: 'back.out(1.600)', scrollTrigger: { trigger: wall, start: 'top 65%' } })
    }
    return () => d.forEach(x => x.kill())
  })
  return <section ref={ref} data-world="kids" id="kids" className="kids era">
    <header><h2 className="big" aria-label="K.I.D.S.">{'K.I.D.S.'.split('').map((c, i) => <span key={i} aria-hidden="true">{c}</span>)}</h2><p className="when">August 13, 2010. He’s eighteen.</p></header>
    <div className="cols"><p className="lead">It’s a record about being a kid, made while he still was one. He signed to a label across town in July and had it out by August, free, on the internet, where everyone he knew already was.</p>
      <div><p>Radio didn’t play it. It travelled by video, by word of mouth and by a lot of driving. “Nikes on My Feet” and “Kool Aid &amp; Frozen Pizza” each went past fifty million views. The first tour, the Incredibly Dope Tour, sold out every stop.</p><PutOn k="kids">Play the tape</PutOn></div></div>
    <div className="wall"><p className="hand note">Take the flyers down, move them around. Nobody’s watching.</p>
      <Photo k="toronto" className="fly pic" />
      {FLY.map(f => <article key={f.c} className={'fly ' + f.c}><small>{f.top}</small>{f.i === undefined ? <h3>{f.h}</h3> : <Track k="kids" i={f.i} />}<p>{f.b}</p><span className="tabs" aria-hidden="true">{Array.from({ length: 7 }, (_, i) => <i key={i} />)}</span></article>)}
    </div>
  </section>
}

const FALL: [number, number, ReactNode][] = [
  [0, 0, <b className="score">1.0</b>],
  [-0.12, -0.05, <span>That’s what Pitchfork gave the number one album. Out of ten.</span>],
  [0.14, 0.06, <span>He was nineteen, and it read to him like a review of who he was.</span>],
  [-0.1, 0.08, <span>He was in the middle of two hundred and fifty shows. To get through them he started drinking cough syrup, and by his own account he got lost in it.</span>],
  [0, 0, <Photo k="wien" />],
  [0.12, -0.06, <span>So he quit wondering what kind of music he should be making, and just said what was on his mind.</span>],
  [-0.12, 0.04, <span>A lot of it was one girl. They’d known each other since middle school.</span>],
  [0.08, 0.07, <span>That’s what this one’s for. It’s a trip into his own head, to see what was in there.</span>],
  [0, -0.02, <span>March 23, 2012. Darker, slower, stranger. It’s the first time he sounds like nobody else.</span>],
  [0, 0, <span>By November he’d got himself off the stuff. It took a few goes. Then he built a room, and went in.</span>],
]
export function Macadelic() {
  const ref = useMotion<HTMLElement>((el, calm) => {
    if (calm) return
    gsap.fromTo(el.querySelector('.big'), { '--yr': 1979 }, { '--yr': 2050, ease: 'none', scrollTrigger: { trigger: el.querySelector('.stick0'), start: 'top 40%', end: 'bottom top', scrub: 0.3 } })
  })
  // each thought starts as a speck in the middle of the spiral, hangs in front of you, then goes past your ears
  const fall = useScrub<HTMLDivElement>((el, p) => {
    const f = el.querySelectorAll<HTMLElement>('.fallen'), x = p * (f.length - 0.15) - 0.25
    f.forEach((e, i) => {
      const u = x - i, last = i === f.length - 1, v = last ? Math.min(u, 0.05) : u, k = Math.exp(1.3 * v + 13 * v ** 3), o = ss(-0.62, -0.36, u) * (last ? 1 : 1 - ss(0.4, 0.56, u))
      e.style.opacity = String(o); e.style.visibility = o < 0.01 ? 'hidden' : 'visible'; if (o < 0.01) return
      const [dx, dy] = FALL[i], far = Math.min(6, k); e.style.transform = `translate(-50%,-50%) translate(${dx * far * innerWidth * (innerWidth < 800 ? 0.15 : 0.55)}px,${dy * far * innerHeight}px) rotate(${v * -15}deg) scale(${k})`
    })
  })
  return <section ref={ref} data-world="macadelic" id="macadelic" className="macadelic era">
    <div className="stick0"><h2 className="big">Mac<wbr />adelic</h2></div>
    <div className="falling" ref={fall}><div className="stick">{FALL.map(([, , c], i) => <div className="fallen" data-s key={i}>{c}</div>)}</div></div>
    <PutOn k="macadelic">Go under</PutOn>
  </section>
}

const Doodle = ({ d }: { d: string }) => <svg viewBox="0 0 320 200" className="doodle" aria-hidden="true"><path d={d} pathLength={1} /></svg>
const CH = [
  { n: '02', t: 'The cave', c: 'In the summer of 2012 he left Pittsburgh for Los Angeles and turned the pool house into a studio. Red bulbs, no daylight, beanbags, a wooden Buddha’s head looking at a Jimi Hendrix blanket. He hardly came out of it.', cc: '[door closes]', d: 'M112 104C82 104 82 156 112 156ZM112 104C112 92 104 92 104 104C100 20 220 20 216 104C216 92 208 92 208 104ZM208 104V156C238 156 238 104 208 104M208 156C206 186 150 160 140 180S92 196 60 180 34 172 20 178' },
  { n: '03', t: 'Sound off', c: 'There was always a screen going with the sound down. Football, or films about animals. He liked playing along to it, the way a composer scores a picture. That’s the title.', cc: '[whale, silent]', d: 'M24 112C40 66 110 44 176 66 214 80 240 108 268 104L294 70 300 104 282 130C250 142 214 150 170 150 100 152 40 150 24 112H96M74 96a4 4 0 1 1 .1 0M150 150C158 168 176 178 192 176L180 150M110 52C106 34 92 30 84 34M110 52C112 32 126 28 134 32' },
  { n: '05', t: 'Larry Fisherman', c: 'So he learned to make the pictures’ music himself. This is the name he produced under: hours at a time on eight bars, barefoot. He built most of the album this way, then produced all of Stolen Youth for Vince Staples.', cc: '[line cast, water, patience]', d: 'M20 60C70 20 120 24 170 52L236 30V118C236 136 216 136 218 120M20 150C44 138 60 162 84 150S124 138 148 150 188 162 212 150 252 138 300 150M96 112C116 92 142 96 156 110L172 98V124L156 112C142 126 116 130 96 112' },
  { n: '06', t: 'Larry Lovestein', c: 'And if nobody was listening, he could be anyone. He’d always pictured himself as a lounge singer of seventy, so that November he put out an EP as one.', cc: '[brushes on snare, ice in glass]', d: 'M160 190V96M160 96C142 96 140 60 160 60S178 96 160 96M130 190H190M60 60H112L86 96ZM86 96V140M70 140H102M214 84L240 98 214 112ZM266 84L240 98 266 112Z' },
  { n: '08', t: 'Delusional Thomas', c: 'Not all of them were nice. This one has a squeaky voice and terrible ideas, and gets a whole tape on Halloween. Mac called him a complete character. He turns up again later.', cc: '[pitched-up snickering]', d: 'M110 60C120 20 200 20 210 60C226 110 200 170 160 176C120 170 94 110 110 60M128 82L150 92 128 100ZM192 82L170 92 192 100ZM124 126C140 150 180 150 196 126L184 132 172 126 160 134 148 126 136 132Z' },
  { n: '11', t: 'Malcolm', c: 'Four hundred songs later, by his count, there were sixteen to keep. They were the most personal he’d written. He took them on the road that summer with a live band behind him.', cc: '[a room singing back]', d: '' },
]
export function Movies() {
  const [ch, setCh] = useState(0), c = CH[ch], tv = useRef<HTMLDivElement>(null), { calm } = useSite()
  useEffect(() => {
    if (calm) return; const s = tv.current!
    const t = gsap.timeline().fromTo(s.querySelector('.snow'), { opacity: 1 }, { opacity: 0.1, duration: 0.5, ease: 'steps(5)' }, 0); const p = s.querySelector('.doodle path'); if (p) t.fromTo(p, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 2.2, ease: 'power1.inOut' }, 0.15); return () => { t.kill() }
  }, [ch, calm])
  const reel = useScrub<HTMLDivElement>((_, p) => setCh(Math.min(CH.length - 1, Math.floor(p * CH.length))))
  const tune = (i: number) => { if (calm) setCh(i); else seek(reel.current!, (i + 0.5) / CH.length) }
  const ref = useMotion<HTMLElement>((el, calm) => { if (calm) return; gsap.from(el.querySelectorAll('.credits b'), { opacity: 0, duration: 1.4, stagger: 0.35, scrollTrigger: { trigger: el, start: 'top 20%' } }) })
  return <section ref={ref} data-world="movies" id="movies" className="movies era">
    <h2 className="credits" aria-label="Watching Movies with the Sound Off">{['Watching', 'Movies', 'with', 'the', 'Sound', 'Off'].map(w => <b key={w} className={w.length < 5 ? 'sm' : ''} aria-hidden="true">{w}</b>)}</h2>
    <p className="sub">A house in the Los Angeles hills, a film on mute, somebody working out what the picture ought to sound like.</p>
    <div className="reel" ref={reel}><div className="stick"><div className="set">
      <div className="tv" data-anchor ref={tv}><div className={'screen c' + ch}>{c.d ? <Doodle d={c.d} /> : <img src={import.meta.env.BASE_URL + 'photos/space.webp'} width={1100} height={1641} alt="Mac Miller singing on the Space Migration Tour, 2013. Photo: The Come Up Show, CC BY 2.0" loading="lazy" />}<span className="chn">{c.n}</span><p className="cc">{c.cc}</p><div className="snow" aria-hidden="true" /></div></div>
      <div className="remote"><div className="keys" role="group" aria-label="Channels">{CH.map((x, i) => <button key={x.n} aria-pressed={i === ch} aria-label={`Channel ${x.n}, ${x.t}`} onClick={() => tune(i)}>{x.n}</button>)}</div>
        <div aria-live="polite"><h3>{c.t}</h3><p>{c.c}</p></div></div>
    </div></div></div>
    <div className="after"><p className="verdict">7.0</p><p>June 18, 2013. Same website that gave the last one 1.0. He’d gone into a dark room to find out if he could do it himself, and he could.</p>
      <p>The day after it came out he drove around Los Angeles looking for it in shops, like anybody would.</p><PutOn k="movies">Turn the sound on</PutOn></div>
  </section>
}
