'use client'

import { useState } from 'react'
import { useAudio } from '../lib/AudioContext'
import styles from './GlobalMusicControls.module.css'

export default function GlobalMusicControls() {
  const [open, setOpen] = useState(false)
  const { playing, toggle, next, prev, playlist, index, volume, setVolume } = useAudio()
  return <div className={styles.wrap} data-music-controls>
    {open && <div id="global-music-panel" className={styles.panel}>
      <span className={styles.title}>{playlist[index]?.title}</span>
      <div className={styles.row}>
        <button type="button" onClick={prev} aria-label="Previous track">‹‹</button>
        <button type="button" onClick={next} aria-label="Next track">››</button>
        <input type="range" min="0" max="1" step="0.01" value={volume} onChange={event => setVolume(Number(event.target.value))} aria-label="Music volume" />
      </div>
    </div>}
    <div className={styles.bar}>
      <button type="button" className={styles.toggle} aria-label="Music" aria-pressed={playing} onClick={() => void toggle()}>MUSIC {playing ? 'ON' : 'OFF'}</button>
      <button type="button" className={styles.more} aria-label="Music settings" aria-expanded={open} aria-controls="global-music-panel" onClick={() => setOpen(!open)}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/></svg>
      </button>
    </div>
  </div>
}
