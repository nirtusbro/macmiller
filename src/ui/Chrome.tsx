import { useEffect, useRef, useState } from 'react'
import { Letters, PHOTOS, useSite } from './shared'
import { onSound, setListening, setStrings, sound } from '../audio/sound'

export function Chrome({ current, setCalm }: { current: string; setCalm: (b: boolean) => void }) {
  const { calm, go } = useSite(), [, r] = useState(0), [err, setErr] = useState<string | null>(null), notes = useRef<HTMLDialogElement>(null), [open, setOpen] = useState(false)
  useEffect(() => onSound(() => r(n => n + 1)), [])
  useEffect(() => { if (!err) return; const t = setTimeout(() => setErr(null), 6000); return () => clearTimeout(t) }, [err])
  useEffect(() => {
    if (!open) return
    const out = (e: Event) => { if (e instanceof KeyboardEvent ? e.key === 'Escape' : !(e.target as Element).closest?.('.tools,.more')) setOpen(false) }
    addEventListener('pointerdown', out); addEventListener('keydown', out); return () => { removeEventListener('pointerdown', out); removeEventListener('keydown', out) }
  }, [open])
  return <>
    <nav className="chrome" aria-label="Records, in order">
      <Letters nav current={current} onPick={go} />
    </nav>
    <button className="more" aria-expanded={open} aria-controls="tools" onClick={() => setOpen(!open)}>{open ? 'Close' : 'Menu'}</button>
    <div className={'tools' + (open ? ' open' : '')} id="tools">
      <button aria-pressed={sound.strings} onClick={() => setStrings(!sound.strings)} data-tip="Makes the line playable. These notes are ours, not his.">Strings {sound.strings ? 'on' : 'off'}</button>
      <button aria-pressed={sound.listening} onClick={async () => setErr(await setListening(!sound.listening))} data-tip="Uses your microphone so the line moves to whatever is playing in the room. Nothing is recorded or sent.">{sound.listening ? 'Stop listening' : 'Let the line listen'}</button>
      <button aria-pressed={calm} onClick={() => setCalm(!calm)} data-tip={calm ? 'Turn the movement back on' : 'Hold the page still'}>{calm ? 'Motion off' : 'Motion on'}</button>
      <button onClick={() => { setOpen(false); notes.current!.showModal() }}>Liner notes</button>
    </div>
    <p className="toast" role="status">{err}</p>
    <dialog ref={notes} className="notes" aria-label="Liner notes" data-lenis-prevent onClick={e => { if (e.target === notes.current) notes.current!.close() }}>
      <button className="x" onClick={() => notes.current!.close()}>Close</button>
      <h2>Liner notes</h2>
      <p>One Line is an unofficial, non-commercial tribute. It isn’t connected to or endorsed by the McCormick family, the estate, Warner Records or Rostrum Records. For anything official, go to <a href="https://www.macmillerswebsite.com" target="_blank" rel="noreferrer">macmillerswebsite.com</a>.</p>
      <h3>Music</h3><p>Every song plays through Spotify’s official embedded player, so plays count and rights holders are paid. No recording is hosted here. The strings you can pluck and the studio loop are synthesised by this page and are not Mac Miller’s music.</p>
      <h3>Pictures</h3><p>All photographs are openly licensed and were cropped and toned for this site. Everything else was drawn in code; no album artwork is reproduced.</p>
      <ul><li>Opening portrait, redrawn as a record groove from a photograph by <a href="https://commons.wikimedia.org/wiki/File:Mac_Miller_2017.jpg" target="_blank" rel="noreferrer">Nicolas Völcker, CC BY-SA 4.0</a>. The redrawn portrait is shared under the same licence.</li>{Object.values(PHOTOS).map(p => <li key={p.url}>{p.cap}: <a href={p.url} target="_blank" rel="noreferrer">{p.by}, {p.lic}</a></li>)}</ul>
      <h3>Facts</h3><p>Dates, chart positions and credits were checked against published sources in December 2026. Anything he said is paraphrased, never quoted.</p>
      <ul>
        {[['Mac Miller, and the pages for each record', 'https://en.wikipedia.org/wiki/Mac_Miller'], ['Mac Miller cover story, Complex, 2013', 'https://www.complex.com/music/2013/01/mac-miller-2013-online-cover-story'], ['Bad Endings, Good Beginnings, Clash', 'https://www.clashmusic.com/features/bad-endings-good-beginnings-mac-miller-interviewed/'], ['Mac Miller and GO:OD AM, Grantland', 'https://grantland.com/features/mac-miller-good-am-album/'], ['Making The Divine Feminine, Complex', 'https://www.complex.com/music/a/grant-rindner/mac-miller-divine-feminine-album-making'], ['Mac Miller and Jon Brion, NZ Herald', 'https://nzherald.co.nz/entertainment/mac-miller-and-jon-brion-had-a-vision-it-almost-came-true/EOLZJKFZ5TJEF32OOQMU73LQNI'], ['On Balloonerism, The Ringer', 'https://www.theringer.com/2025/01/23/music/mac-miller-balloonerism-posthumous-album-review'], ['Mac Miller: Tiny Desk Concert, NPR', 'https://www.npr.org/event/music/635054748/mac-miller-tiny-desk-concert'], ['Thousands gather at Blue Slide Park, CBS Pittsburgh', 'https://www.cbsnews.com/pittsburgh/news/mac-miller-vigil-blue-slide-park-thousands-people'], ['A Celebration of Life, benefit concert', 'https://www.cbsnews.com/pittsburgh/news/mac-miller-benefit-concert-los-angeles'], ['The Mac Miller Fund, The Pittsburgh Foundation', 'https://pittsburghfoundation.org/macmiller']].map(([t, u]) => <li key={u}><a href={u} target="_blank" rel="noreferrer">{t}</a></li>)}
      </ul>
      <h3>Privacy</h3><p>Spotify is contacted only when you press play. The microphone is off unless you turn it on, and its sound never leaves this page. Thoughts tied to balloons stay in this browser.</p>
    </dialog>
  </>
}
