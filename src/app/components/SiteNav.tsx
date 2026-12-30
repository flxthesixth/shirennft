'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState, type MouseEvent } from 'react'
import styles from './SiteNav.module.css'

const links = [
  { label: 'Home', href: '/' },
  { label: 'Collection', href: '/#collection' },
  { label: 'Apply', href: '/submit-wallet' },
]

export default function SiteNav() {
  const [open, setOpen] = useState(false)
  const pathname = usePathname()
  function go(event: MouseEvent, href: string) {
    setOpen(false)
    // Link drops the hash without a hashchange event, so the home page would keep showing Collection or Team.
    if (href !== '/' || pathname !== '/' || event.ctrlKey || event.metaKey || event.shiftKey) return
    event.preventDefault()
    history.pushState(null, '', '/')
    window.dispatchEvent(new HashChangeEvent('hashchange'))
    window.scrollTo(0, 0)
  }
  return <nav className={styles.nav} aria-label="Main navigation">
    <div className={styles.inner}>
      <a className={styles.brand} href="https://x.com/shirennft" target="_blank" rel="noopener noreferrer">SHIRΞN</a>
      <button className={styles.toggle} type="button" aria-label="Toggle menu" aria-expanded={open} aria-controls="site-nav-links" onClick={() => setOpen(!open)}>
        <svg width="28" height="28" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d={open ? 'M6 18L18 6M6 6l12 12' : 'M4 6h16M4 12h16M4 18h16'}/></svg>
      </button>
      <div id="site-nav-links" className={`${styles.links} ${open ? styles.open : ''}`}>
        {links.map(({ label, href }) => href.includes('#')
          ? <a key={href} href={href} onClick={() => setOpen(false)}>{label}</a>
          : <Link key={href} href={href} aria-current={href === pathname ? 'page' : undefined} onClick={event => go(event, href)}>{label}</Link>)}
      </div>
    </div>
  </nav>
}
