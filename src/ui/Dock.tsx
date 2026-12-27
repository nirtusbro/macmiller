import { useEffect, useRef } from 'react'
import { ALBUMS, album, getPlayer, isOn, mmss, openShelf, play, seek, setHost, step, toggle, usePlayer } from '../audio/player'
import { useSite } from './shared'

const LABEL: Record<string, [string, string]> = { kids: ['#ffc921', '#1d2190'], bsp: ['#1f7bea', '#fdf6e6'], macadelic: ['#7b2cff', '#c9ff2e'], movies: ['#1b2026', '#d9e4ea'], faces: ['#e8e5dd', '#0c0c12'], goodam: ['#f59d4a', '#3c1420'], divine: ['#d94a4f', '#ffe3cf'], swimming: ['#0d7f8c', '#d8fff5'], circles: ['#d99a4e', '#3b211a'], balloonerism: ['#5b5f8c', '#ffe0c2'] }
/** A record you can take hold of: drag round to move through the song. */
export function Vinyl({ size, k, live }: { size: number; k: string | null; live?: boolean }) {
  const ref = useRef<HTMLDivElement>(null), ang = useRef(0), drag = useRef<{ a: number; pos: number } | null>(null), { calm } = useSite()
  const [bg, ink] = LABEL[k ?? 'faces']
  useEffect(() => {
    let r = 0, l = performance.now()
    const f = (t: number) => { r = requestAnimationFrame(f); const d = t - l; l = t; const p = getPlayer(); if (!drag.current && !calm && p.playing && live) ang.current += d * 0.2; if (ref.current) ref.current.style.transform = `rotate(${ang.current}deg)` }
    r = requestAnimationFrame(f); return () => cancelAnimationFrame(r)
  }, [calm, live])
  const at = (e: React.PointerEvent) => { const b = ref.current!.parentElement!.getBoundingClientRect(); return Math.atan2(e.clientY - b.top - b.height / 2, e.clientX - b.left - b.width / 2) }
  const end = () => { if (drag.current && live) { seek(drag.current.pos) } drag.current = null }
  return <div className="vinyl" style={{ width: size, height: size, touchAction: 'none' }}
    onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); drag.current = { a: at(e), pos: getPlayer().pos } }}
    onPointerMove={e => { if (!drag.current) return; const a = at(e); let d = a - drag.current.a; if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; drag.current.a = a; ang.current += d * 57.3; drag.current.pos = Math.min(getPlayer().dur - 1, Math.max(0, drag.current.pos + d * 4)) }}
    onPointerUp={end} onPointerCancel={end}>
    <div ref={ref} className="plate"><span className="lab" style={{ background: bg, color: ink }}><i /></span></div><span className="shine" /></div>
}

export function Dock() {
  const p = usePlayer(), host = useRef<HTMLDivElement>(null), t = p.key ? album(p.key).tracks[p.index] : null
  useEffect(() => { setHost(host.current) }, [])
  return <aside className={'dock' + (p.key ? ' live' : '')} aria-label="Record player">
    <Vinyl size={72} k={p.key} live />
    <div className="deck">
      <div className="embed" ref={host} hidden={!p.key} />
      {p.status === 'loading' && <p className="msg">Finding the groove…</p>}
      {p.status === 'failed' && <p className="msg">Spotify didn’t load. <a href={p.key ? `https://open.spotify.com/track/${t!.id}` : '#'} target="_blank" rel="noreferrer">Open it there instead</a></p>}
    </div>
    {t && <div className="ctl"><button onClick={() => step(-1)} aria-label="Previous track">◂</button><button onClick={toggle} aria-label={p.playing ? 'Pause' : 'Play'}>{p.playing ? '❙❙' : '►'}</button><button onClick={() => step(1)} aria-label="Next track">▸</button><small aria-hidden="true">{mmss(p.pos)}</small></div>}
    <button className="shelfbtn" onClick={() => openShelf(true)}>The shelf</button>
  </aside>
}

export function Shelf() {
  const p = usePlayer(), d = useRef<HTMLDialogElement>(null), sel = useRef<HTMLDivElement>(null)
  useEffect(() => { const e = d.current!; if (p.shelf && !e.open) e.showModal(); if (!p.shelf && e.open) e.close() }, [p.shelf])
  return <dialog ref={d} className="shelf" onClose={() => openShelf(false)} onClick={e => { if (e.target === d.current) openShelf(false) }} aria-label="The record shelf" data-lenis-prevent>
    <header><h2>The shelf</h2><p>Ten records. Pull one out.</p><button onClick={() => openShelf(false)}>Close</button></header>
    <div className="spines" ref={sel}>{ALBUMS.map(a => <Spine key={a.key} k={a.key} openAt={p.key === a.key} />)}</div>
    <p className="fine">Music plays through Spotify’s official player. Listeners who aren’t signed in may hear previews.</p>
  </dialog>
}
function Spine({ k, openAt }: { k: string; openAt: boolean }) {
  const a = album(k), p = usePlayer(), [bg, ink] = LABEL[k]
  return <details name="spine" className={'spine s-' + k} open={openAt || undefined} style={{ '--bg': bg, '--ik': ink } as React.CSSProperties}>
    <summary><span className="st">{a.title}</span><span className="sd">{a.date.slice(-4)}</span></summary>
    <div className="inside"><Vinyl size={190} k={k} live={p.key === k} /><ol>{a.tracks.map((t, i) => <li key={t.id}><button className={isOn(p, k, i) ? 'on' : ''} onClick={() => play(k, i)}><span>{t.t}{t.w.length > 0 && <em> with {t.w.join(', ')}</em>}</span><time>{mmss(t.s)}</time></button></li>)}</ol></div>
  </details>
}
