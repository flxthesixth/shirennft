'use client'

import { useState } from 'react'
import { useAudio } from '../lib/AudioContext'
import styles from './GlobalMusicControls.module.css'

export default function GlobalMusicControls() {
  const [open, setOpen] = useState(false)
  const { playing, toggle, next, prev, playlist, index, volume, setVolume } = useAudio()
  return <div className={styles.wrap} data-music-controls>
    {open && <div id="global-music-panel" className={styles.panel}>
      <div className={styles.head}>
        <span className={styles.title}>{playlist[index]?.title}</span>
        <button type="button" aria-label="Music" aria-pressed={playing} onClick={() => void toggle()}>MUSIC {playing ? 'ON' : 'OFF'}</button>
      </div>
      <div className={styles.row}>
        <button type="button" onClick={prev} aria-label="Previous track">‹‹</button>
        <button type="button" onClick={next} aria-label="Next track">››</button>
        <input type="range" min="0" max="1" step="0.01" value={volume} onChange={event => setVolume(Number(event.target.value))} aria-label="Music volume" />
      </div>
    </div>}
    <button type="button" className={styles.icon} aria-label="Music settings" aria-expanded={open} aria-controls="global-music-panel" onClick={() => setOpen(!open)}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>{!playing && <path d="M3 3l18 18"/>}</svg>
    </button>
  </div>
}
