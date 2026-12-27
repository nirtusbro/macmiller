import { useSyncExternalStore } from 'react'
import albums from '../data/albums.json'
export interface Track { id: string; t: string; w: string[]; s: number }
export interface Album { key: string; id: string; title: string; date: string; tracks: Track[] }
export const ALBUMS = albums as Album[]
export const album = (k: string) => ALBUMS.find(a => a.key === k)!

interface State { key: string | null; index: number; playing: boolean; pos: number; dur: number; status: 'idle' | 'loading' | 'ready' | 'failed'; shelf: boolean }
let state: State = { key: null, index: 0, playing: false, pos: 0, dur: 0, status: 'idle', shelf: false }
const subs = new Set<() => void>()
const set = (p: Partial<State>) => { state = { ...state, ...p }; subs.forEach(f => f()) }
export const getPlayer = () => state
export const usePlayer = () => useSyncExternalStore(f => { subs.add(f); return () => { subs.delete(f) } }, () => state)
export const openShelf = (shelf: boolean) => set({ shelf })

interface Controller { loadUri(u: string): void; play(): void; resume(): void; pause(): void; togglePlay(): void; seek(s: number): void; addListener(e: string, f: (e: { data: { isPaused: boolean; position: number; duration: number } }) => void): void }
declare global { interface Window { onSpotifyIframeApiReady?: (api: { createController(el: HTMLElement, o: object, cb: (c: Controller) => void): void }) => void } }
let ctl: Controller | null = null, host: HTMLElement | null = null, ended = false
export const setHost = (el: HTMLElement | null) => { host = el }

// Spotify is contacted only after someone asks to hear something.
function boot(uri: string) {
  set({ status: 'loading' })
  const fail = window.setTimeout(() => state.status === 'loading' && set({ status: 'failed' }), 12000)
  window.onSpotifyIframeApiReady = api => {
    if (!host) return
    const el = document.createElement('div'); host.replaceChildren(el)
    api.createController(el, { uri, width: '100%', height: 80, theme: 'dark' }, c => {
      ctl = c
      c.addListener('ready', () => { clearTimeout(fail); if (state.status !== 'ready') { set({ status: 'ready' }); c.play() } })
      c.addListener('playback_update', ({ data }) => {
        const pos = data.position / 1000, dur = data.duration / 1000
        if (!data.isPaused && dur > 0 && dur - pos < 0.7) ended = true
        set({ playing: !data.isPaused, pos, dur })
        if (ended && data.isPaused) { ended = false; step(1) }
      })
    })
  }
  const s = document.createElement('script'); s.src = 'https://open.spotify.com/embed/iframe-api/v1'; s.async = true
  s.onerror = () => { clearTimeout(fail); set({ status: 'failed' }) }
  document.body.append(s)
}
export function play(key: string, index = 0) {
  const a = album(key); if (!a) return
  if (state.key === key && state.index === index && ctl) { ctl.togglePlay(); return }
  const uri = 'spotify:track:' + a.tracks[index].id
  ended = false; set({ key, index, pos: 0, dur: a.tracks[index].s, playing: false })
  if (ctl) { ctl.loadUri(uri); ctl.play() } else if (state.status !== 'loading') boot(uri)
}
export const toggle = () => ctl?.togglePlay()
export const seek = (s: number) => ctl?.seek(Math.max(0, s))
export const step = (d: number) => { if (!state.key) return; const n = album(state.key).tracks.length; play(state.key, (state.index + d + n) % n) }
export const isOn = (s: State, key: string, i: number) => s.key === key && s.index === i
export const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`
