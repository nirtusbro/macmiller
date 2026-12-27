import { useEffect, useState } from 'react'
import { gsap, PutOn, useMotion } from '../ui/shared'
import { Beat, clamp, seek, ss, turns, useScrub } from '../ui/scene'

// The face on this page is drawn by the line itself (see SHAPES.faces). It keeps redrawing as you scroll.
export function Faces() {
  const beats = useScrub<HTMLDivElement>(turns)
  return <section data-world="faces" id="faces" className="faces era">
    <div className="first"><h2 className="big">Faces</h2>
      <p className="lead">He’d come off a year of touring with nothing booked. He went down to the red room by the pool, and more or less stayed there.</p></div>
    <div className="night" ref={beats}><div className="stick">
      <Beat h="Any hour">The door was always open. Friends came through at any time of night and ended up on something. Most of it he produced himself.</Beat>
      <Beat h="No hour">He was using every day. He said later it was like hallucinating, and that not sleeping had started to feel ordinary.</Beat>
      <Beat h="Every mood">It’s a jazz record. It’s very funny. It’s also about dying, sometimes in the same verse, and he wasn’t being poetic about it.</Beat>
      <Beat h="The last one">He called the final song “Grand Finale”. He told people afterwards that he’d meant it: he thought it would be the last thing he made.</Beat>
      <Beat h="For nothing">His label deal was up, so there was nobody to ask. He put it out free on Mother’s Day, 2014. It was for the fans, he said, and it was selfish too. He needed it out of him.</Beat>
      <Beat h="It wasn’t">The last one, that is. A lot of people think it’s the best thing he made. He liked how raw it was. That summer he picked up the phone.</Beat>
    </div></div>
    <PutOn k="faces">Play it from the top</PutOn>
  </section>
}

const N = 8
const MORNING: [string, string][] = [
  ['Europe, summer 2014', 'The tour’s a mess and so is he. He gets drunk and rings Rick Rubin and asks for help.'],
  ['Malibu', 'Every day he goes over to Rubin’s and sits at the keyboard. He cries every day too. Then it’s three days a week. Then it’s one.'],
  ['Los Angeles', 'He looks at the house with the red room. If he stays there, he thinks, he’s finished.'],
  ['Brooklyn', 'A flat by the water. Boxes in the corner, a cat on the spiral stairs. He gets up early now. He drinks coffee. He’d missed having seasons.'],
  ['Any minute now', 'He could make another sad one. He’d rather make one that feels good to wake up to.'],
]
/** A window blind with writing on it. Every line of text sits on one slat, and the slats turn over to the next thing. */
function Blind() {
  const ref = useScrub<HTMLDivElement>((el, p) => {
    const x = p * (MORNING.length + 0.8), j = Math.min(MORNING.length - 1, Math.floor(x)), f = clamp((Math.min(x, MORNING.length) - j - 0.62) / 0.38), end = j === MORNING.length - 1, up = ss(MORNING.length - 0.05, MORNING.length + 0.7, x)
    el.querySelectorAll<HTMLElement>('.slat').forEach((s, i) => {
      const k = clamp(f * 1.7 - (i / N) * 0.7), past = k >= 0.5, on = past && !end ? j + 1 : j
      s.style.transform = `translateY(${-up * 105}vh) rotateX(${end ? ss(0, 1, k) * 86 : past ? (1 - k) * -180 : k * 180}deg)`
      ;[...s.children].forEach((c, n) => { (c as HTMLElement).style.visibility = n === on ? 'visible' : 'hidden' })
    })
  })
  return <div className="blind" ref={ref}><div className="stick">
    <ol className="said">{MORNING.map(([h, t]) => <li key={h}><h3>{h}</h3><p>{t}</p></li>)}</ol>
    <div className="slats" aria-hidden="true">{Array.from({ length: N }, (_, i) => <div className="slat" data-s key={i} >{MORNING.map(([h, t]) => <div className="face" data-s key={h}><div className={'txt r' + i}><b>{h}</b>{t}</div></div>)}</div>)}</div>
  </div></div>
}
export function GoodAm() {
  const [now, setNow] = useState(new Date())
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(t) }, [])
  const hr = now.getHours(), clock = now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
  const line = hr < 5 ? 'which is hardly morning at all.' : hr < 12 ? 'so this one’s for real.' : hr < 18 ? 'but it’s morning somewhere.' : 'but let’s say it anyway.'
  const ref = useMotion<HTMLElement>((el, calm) => { if (calm) return; gsap.from(el.querySelector('.paper'), { rotation: 7, y: 160, transformOrigin: '50% 100%', ease: 'none', scrollTrigger: { trigger: el.querySelector('.paper'), start: 'top bottom', end: 'top 25%', scrub: 0.4 } }) })
  return <section ref={ref} data-world="goodam" id="goodam" className="goodam era">
    <div className="wake"><p className="clock"><time>{clock}</time></p><p>It’s {clock} where you are, {line}</p></div>
    <Blind />
    <article className="paper">
      <header><span>September 18, 2015</span><h2>GO:OD AM</h2><span>Breakfast edition</span></header>
      <div className="colsx">
        <div className="c1"><h3>Man gets up, opens blinds</h3><p>Malcolm McCormick, 23, of Pittsburgh, is reported to be awake. He has a new label, Warner Bros., which he chose because it seemed to him the most independent-minded of the companies he met.</p><p>He has told reporters he’s a great deal healthier than he was, though not all the way there, and seems to see no reason to pretend otherwise.</p><p>The album opened at number four. He took the first show home, and gave Pittsburgh a weekend of free events before it.</p><PutOn k="goodam">Good morning</PutOn></div>
        <div className="c2"><h3>Record found to run like a clock</h3><p>The artist says it’s split up that way on purpose. It opens in a dream and spends the second song waking up.</p><p>Asked what it was all for, the artist said the album isn’t about having got better. It’s about the getting. Some of it is clear-headed and some of it isn’t, and he left both in.</p><h3>Cat relocates</h3><p>Atticus, a cat, has moved to Brooklyn. He was last seen on the stairs and had no comment.</p><h3>Sport</h3><p>Local man throws first pitch at Pirates game. Dream since childhood, one assumes.</p></div>
        <div className="c3"><h3>Album sold as cereal</h3><svg viewBox="0 0 200 210" role="img" aria-label="Drawing of a cereal box and a bowl"><g fill="none" stroke="currentColor" strokeWidth="2.400" strokeLinejoin="round"><path d="M62 20H138V140H62ZM138 20 156 32V150L138 140M62 20 80 8 156 8V32M74 60a26 26 0 0 1 52 0M66 60H134M100 26V18M76 36 70 30M124 36 130 30M74 76H126M74 86H112M74 96H122" /><path d="M36 160H164C164 190 140 202 100 202S36 190 36 160ZM60 160c4-10 12-8 14 0M86 160c2-12 14-12 16 0M116 160c4-9 12-9 14 0" /></g></svg><p>A special edition shipped in a real cereal box, with cereal, a plastic bowl and a surprise.</p><h3>Also an alarm clock</h3><p>Two weeks before release he put out a phone app that woke people up with bits of the new songs.</p><h3>Weather</h3><p>Clearing.</p></div>
      </div>
    </article>
  </section>
}

const PETALS = 7
const Petal = () => <svg viewBox="0 0 200 320"><path d="M100 318C40 262 4 190 12 112 18 48 62 6 98 26 134 2 184 44 189 110 196 190 160 262 100 318Z" className="pt" /><path d="M100 306C96 220 92 130 97 52M97 250C70 200 50 150 46 100M99 240C128 196 148 150 153 104M97 180C84 140 74 104 74 70M98 176C112 138 122 106 124 74" className="vn" /></svg>
export function Divine() {
  const ref = useMotion<HTMLElement>((el, calm) => { if (calm) return; el.querySelectorAll('.big span').forEach((s, i) => gsap.from(s, { xPercent: i % 2 ? 40 : -40, opacity: 0, ease: 'none', scrollTrigger: { trigger: el, start: 'top 45%', end: 'top -10%', scrub: 0.6 } })) })
  const pull = useScrub<HTMLDivElement>((el, p) => {
    turns(el, p); const x = p * (PETALS + 1); el.querySelector<HTMLElement>('.tug')!.style.opacity = String(1 - ss(0.75, 1, x))
    el.querySelectorAll<HTMLElement>('.petal').forEach((q, i) => {
      const k = clamp((x - i - 0.72) / 0.75), side = i % 2 ? 1 : -1
      q.style.transform = `translate(${side * Math.sin(k * 7) * 9 + side * k * 8}vh,${(k * k * 125).toFixed(2)}vh) rotate(${(i / PETALS) * 360 + side * k * 95}deg) scale(${1 + 0.05 * Math.sin(Math.min(1, k * 12) * Math.PI)}) rotateY(${k * 200}deg)`
      q.style.visibility = k >= 1 ? 'hidden' : 'visible'
    })
  })
  const next = (i: number) => seek(pull.current!, Math.min(1, (i + 1.4) / (PETALS + 1)))
  return <section ref={ref} data-world="divine" id="divine" className="divine era">
    <h2 className="big"><span>The</span> <span>Divine</span> <span>Feminine</span></h2>
    <div className="pull" ref={pull}><div className="stick">
      <div className="bloom" aria-hidden="true">{Array.from({ length: PETALS }, (_, i) => <button key={i} tabIndex={-1} className={'petal q' + (i % 3)} data-s onClick={() => next(i)}><Petal /></button>)}</div>
      <div className="beats">
        <Beat h="A question">Someone in an audience asked him which emotion he’d take on next. He thought it over, and noticed he’d never really made love songs.</Beat>
        <Beat h="A small one">It was going to be a short EP about love. It kept opening.</Beat>
        <Beat h="A stranger">That December he tweeted that he wanted piano. A pianist he’d never met, Aja Grant, is the first thing you hear on the album.</Beat>
        <Beat h="A window">He was sober, up early, drinking iced coffee. For the first time his studio had daylight in it.</Beat>
        <Beat h="A voice">His friends had always told him to sing more, and he’d been keeping it down. Here he sings nearly as much as he raps.</Beat>
        <Beat h="A girlfriend">Ariana Grande is on it, and “Cinderella” is about her. The rest, he said, is bigger than any one person.</Beat>
        <Beat h="An idea">It’s in the title. Whatever runs the universe is feminine: it’s love, and it’s mercy, and most of what he knew about either he’d learned from women.</Beat>
        <Beat h="And his grandmother">He was in New York and she was in Pittsburgh, so he asked his mother to get her talking about how she and Poppy fell in love. He’d been chasing that story all his life. She has the last word on the record.</Beat>
      </div>
      <p className="hand tug" data-s aria-hidden="true">Go on, pull one</p>
    </div></div>
    <PutOn k="divine">Dim the lights</PutOn>
  </section>
}

// The line is the swimmer here (see SHAPES.swimming). Scrolling is what moves his arms.
export function Swimming() {
  const ref = useMotion<HTMLElement>((el, calm) => {
    if (calm) return
    gsap.to(el.querySelectorAll<HTMLElement>('.big span'), { '--wd': 150, y: 18, duration: 2.8, stagger: { each: 0.28, repeat: -1, yoyo: true }, ease: 'sine.inOut' })
    el.querySelectorAll('.lengths li').forEach(l => gsap.from(l.children, { opacity: 0, y: 50, stagger: 0.12, ease: 'none', scrollTrigger: { trigger: l, start: 'top 96%', end: 'top 62%', scrub: 0.4 } }))
  })
  return <section ref={ref} data-world="swimming" id="swimming" className="swimming era">
    <h2 className="big" aria-label="Swimming">{'Swimming'.split('').map((c, i) => <span key={i} aria-hidden="true">{c}</span>)}</h2>
    <p className="lead top">He’s twenty-six. It isn’t about drowning. It’s about what you do with your arms.</p>
    <ol className="lengths">
      <li><h3>Away from the wall</h3><p>He starts it at the end of 2016, on the road with the love record. The first song goes through eleven other versions. Then he goes back to the one he had.</p></li>
      <li><h3>Two years</h3><p>There are months of false starts. He’s in the studio all the time and can’t say what it’s about yet.</p></li>
      <li><h3>The deep end</h3><p>In May 2018 he and Ariana Grande split up. The same month he crashes his car, drunk, and is arrested. All of it’s in the papers. He drops out of sight.</p></li>
      <li><h3>Arms</h3><p>He works out every morning, because it puts his head in the right place for the day. Then he goes back to the songs.</p></li>
      <li><h3>Not a breakup album</h3><p>People kept calling it one, and it bothered him. It was a small window to look at a whole life through.</p></li>
      <li><h3>What it’s for</h3><p>He didn’t want it to be only happy, or only sad. He wanted good days and bad days, and the mornings you don’t feel like doing anything at all.</p></li>
      <li><h3>Air</h3><p>It’s out on August 3. That week you could watch him play three of the songs in an office for NPR, with Thundercat on bass and a string quartet who’d had the music a week. He looks happy.</p></li>
    </ol>
    <div className="top"><PutOn k="swimming">Get in</PutOn></div>
    <div className="still"><p>Malcolm died on September 7, 2018, at home in Los Angeles. It was an accidental overdose. He was twenty-six, with a video to shoot that day and a tour in October.</p><p>There was another record, already well under way. He’d meant the two to go together: swimming, in circles.</p></div>
  </section>
}
