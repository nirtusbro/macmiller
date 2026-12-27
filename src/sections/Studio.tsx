import { useEffect, useRef, useState } from 'react'
import { setPart, stopParts, type Part } from '../audio/sound'
import { Track, useSite } from '../ui/shared'

const JACKS: { n: string; r: string; p: Part; c: string; d: string; k: string; i: number }[] = [
  { n: 'Thundercat', r: 'bass', p: 'bass', c: '#e8502e', d: 'A close friend first. Plays bass on eight of Balloonerism’s songs, sings on Swimming, and sat in at the Tiny Desk.', k: 'swimming', i: 2 },
  { n: 'Jon Brion', r: 'keys', p: 'keys', c: '#f2b441', d: 'Composer and producer. Worked with him on Swimming, then finished Circles from what the two of them had talked through.', k: 'circles', i: 3 },
  { n: 'Anderson .Paak', r: 'drums', p: 'drums', c: '#5fb0a5', d: 'The other half of “Dang!”. They took it to The Late Show the night before the album came out.', k: 'divine', i: 1 },
  { n: 'Vince Staples', r: 'tape', p: 'tape', c: '#d8d2c2', d: 'Mac produced the whole of Stolen Youth for him in 2013, as Larry Fisherman.', k: 'faces', i: 19 },
  { n: 'Earl Sweatshirt', r: 'bells', p: 'bells', c: '#9a86d6', d: 'Guest, neighbour, and the producer of “Polo Jeans” and “New Faces v2” under a name of his own.', k: 'movies', i: 2 },
  { n: 'Ariana Grande', r: 'voice', p: 'hum', c: '#f09aa8', d: '“The Way” took them both into the top ten in 2013. This one is the slower dance.', k: 'divine', i: 8 },
  { n: 'ScHoolboy Q', r: 'guitar', p: 'guitar', c: '#7fb04f', d: 'They cut nine songs together while Watching Movies was being made. One made the record.', k: 'faces', i: 2 },
  { n: 'SZA', r: 'strings', p: 'strings', c: '#5d8fd9', d: 'Sings on two Balloonerism songs, recorded years before most people knew her name.', k: 'balloonerism', i: 1 },
]
interface Cable { p: { x: number; y: number; ox: number; oy: number }[]; on: boolean; tx: number; ty: number; hx: number; hy: number; k: number; c: string }
export function Studio() {
  const [on, setOn] = useState<number[]>([]), [last, setLast] = useState<number | null>(null), { calm } = useSite()
  const board = useRef<HTMLDivElement>(null), cv = useRef<HTMLCanvasElement>(null), cables = useRef<Cable[]>([]), wake = useRef(() => {})
  useEffect(() => {
    const b = board.current!, c = cv.current!, g = c.getContext('2d')!; let raf = 0, idle = 0, W = 0, H = 0
    const at = (sel: string): [number, number] => { const r = b.getBoundingClientRect(), e = b.querySelector(sel)!.getBoundingClientRect(); return [e.left + e.width / 2 - r.left, e.top + e.height / 2 - r.top] }
    const size = () => { const r = b.getBoundingClientRect(), d = Math.min(2, devicePixelRatio); W = r.width; H = r.height; c.width = W * d; c.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); cables.current.forEach((q, i) => { [q.hx, q.hy] = at(`[data-out="${i}"]`); if (q.on) [q.tx, q.ty] = at(`[data-in="${i}"]`) }); wake.current() }
    cables.current = JACKS.map((j, i) => { const [x, y] = at(`[data-out="${i}"]`); return { p: Array.from({ length: 22 }, () => ({ x, y, ox: x, oy: y })), on: false, tx: x, ty: y, hx: x, hy: y, k: 0, c: j.c } })
    const draw = () => {
      g.clearRect(0, 0, W, H); let mv = 0
      for (const q of cables.current) {
        q.k += ((q.on ? 1 : 0) - q.k) * (calm ? 1 : 0.14); if (q.k < 0.01 && !q.on) continue
        const ex = q.hx + (q.tx - q.hx) * q.k, ey = q.hy + (q.ty - q.hy) * q.k, n = q.p.length, seg = (Math.hypot(q.tx - q.hx, q.ty - q.hy) * 1.16 + 50) / (n - 1) * Math.max(0.05, q.k)
        for (let s = 0; s < (calm ? 160 : 1); s++) {
          for (const a of q.p) { const vx = (a.x - a.ox) * 0.965, vy = (a.y - a.oy) * 0.965; a.ox = a.x; a.oy = a.y; a.x += vx; a.y += vy + 0.55; mv += Math.abs(vx) + Math.abs(vy) }
          for (let it = 0; it < 14; it++) { q.p[0].x = q.hx; q.p[0].y = q.hy; q.p[n - 1].x = ex; q.p[n - 1].y = ey; for (let i = 0; i < n - 1; i++) { const a = q.p[i], z = q.p[i + 1], dx = z.x - a.x, dy = z.y - a.y, l = Math.hypot(dx, dy) || 1, f = (l - seg) / l / 2; a.x += dx * f; a.y += dy * f; z.x -= dx * f; z.y -= dy * f } }
        }
        const path = () => { g.beginPath(); g.moveTo(q.p[0].x, q.p[0].y); for (let i = 1; i < n - 1; i++) g.quadraticCurveTo(q.p[i].x, q.p[i].y, (q.p[i].x + q.p[i + 1].x) / 2, (q.p[i].y + q.p[i + 1].y) / 2); g.lineTo(ex, ey) }
        g.lineCap = 'round'; g.save(); g.translate(5, 9); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 9; path(); g.stroke(); g.restore()
        g.strokeStyle = q.c; g.lineWidth = 7; path(); g.stroke(); g.strokeStyle = 'rgba(255,255,255,.28)'; g.lineWidth = 1.6; g.save(); g.translate(-1.4, -1.8); path(); g.stroke(); g.restore()
        g.fillStyle = '#17110f'; for (const [x, y] of [[q.hx, q.hy], [ex, ey]]) { g.beginPath(); g.arc(x, y, 11, 0, 7); g.fill() } g.fillStyle = q.c; for (const [x, y] of [[q.hx, q.hy], [ex, ey]]) { g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill() }
      }
      idle = mv < 0.6 ? idle + 1 : 0; raf = idle > 40 || calm ? 0 : requestAnimationFrame(draw)
    }
    wake.current = () => { idle = 0; if (!raf) raf = requestAnimationFrame(draw) }
    const ro = new ResizeObserver(size); ro.observe(b); size()
    const io = new IntersectionObserver(([e]) => { if (!e.isIntersecting) { stopParts() } else cables.current.forEach((q, i) => q.on && setPart(JACKS[i].p, true)) }); io.observe(b)
    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); stopParts() }
  }, [calm])
  const flip = (i: number) => {
    const o = !on.includes(i), q = cables.current[i]; setOn(o ? [...on, i] : on.filter(x => x !== i)); if (o) setLast(i); else if (last === i) setLast(null)
    if (o) { const r = board.current!.getBoundingClientRect(), e = board.current!.querySelector(`[data-in="${i}"]`)!.getBoundingClientRect(); q.tx = e.left + e.width / 2 - r.left; q.ty = e.top + e.height / 2 - r.top }
    q.on = o; setPart(JACKS[i].p, o); wake.current()
  }
  const L = last === null ? null : JACKS[last]
  return <section data-world="studio" id="studio" className="studio era">
    <header><h2>Everybody came by</h2><p className="lead">Next to the pool there was a room with no windows. He called it the Sanctuary, and it was also known as the Red Room. For a few years, a good part of a generation walked through it.</p></header>
    <div className="board" ref={board}>
      <div className="outs"><span className="tape">Malcolm</span><div>{JACKS.map((_, i) => <i key={i} data-out={i} className="hole" />)}</div></div>
      <div className="ins">{JACKS.map((j, i) => <button key={j.n} onClick={() => flip(i)} aria-pressed={on.includes(i)} aria-label={`${on.includes(i) ? 'Unplug' : 'Plug in'} ${j.n}, ${j.r}`}><i className="hole" data-in={i} /><span className="tape">{j.n}</span><small>{j.r}</small></button>)}</div>
      <canvas ref={cv} aria-hidden="true" />
    </div>
    <div className="sheet" aria-live="polite">{L ? <><h3>{L.n}</h3><p>{L.d}</p><Track k={L.k} i={L.i} className="pill" /></> : <p>Plug somebody in. Each cable adds a part to a loop we made for this page, so nothing you hear here is his. The songs are.</p>}{on.length > 2 && <p className="hand">that’s a session</p>}</div>
  </section>
}
