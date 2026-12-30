"use client"

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import Frame from '../components/Frame'
import AnimatedBeamMultipleOutputDemo from '@/components/AnimatedBeamMultipleOutputDemo'
import { AnimatedBeam } from '@/components/ui/animated-beam'
import {
  ScrollVelocityContainer,
  ScrollVelocityRow,
} from '@/registry/magicui/scroll-based-velocity'
import Loading from './Loading'

const featuredArtwork = ['Kucingg.png', 'azura.png', 'dam.png', 'felixnew.png', 'hainguyen.png', 'jun.png', 'krisna.png', 'ripdoteth.png', 'ryuji.png', 'safetybot.png', 'samarth.png', 'samb.png', 'sasha.png', 'thaiji.png'].map((name) => `/SHIREN%20NFT/${name}`)

type Props = {
  onSelect?: (id: 'pass' | 'about') => void
  discordUrl?: string
  skipIntroDelay?: boolean
  isInitialLoad?: boolean
}

export function ScrollBasedVelocityDemo() {
  return (
    <div className="relative flex w-full flex-col items-center justify-center overflow-hidden">
      <ScrollVelocityContainer className="text-4xl font-bold tracking-[-0.02em] md:text-7xl md:leading-[5rem]">
        <ScrollVelocityRow baseVelocity={20} direction={1}>
          SHIREN
        </ScrollVelocityRow>
        <ScrollVelocityRow baseVelocity={20} direction={-1}>
          RISE
        </ScrollVelocityRow>
      </ScrollVelocityContainer>
      <div className="from-background pointer-events-none absolute inset-y-0 left-0 w-1/4 bg-gradient-to-r"></div>
      <div className="from-background pointer-events-none absolute inset-y-0 right-0 w-1/4 bg-gradient-to-l"></div>
    </div>
  )
}

function TypedTagline() {
  const text = 'There is always RISE within SHIREN.'
  const [count, setCount] = useState(0)
  const ref = useRef<HTMLParagraphElement>(null)

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setCount(text.length)
      return
    }
    let timer: number | undefined
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      observer.disconnect()
      let next = 0
      timer = window.setInterval(() => {
        next++
        setCount(next)
        if (next === text.length) window.clearInterval(timer)
      }, 55)
    })
    if (ref.current) observer.observe(ref.current)
    return () => { observer.disconnect(); window.clearInterval(timer) }
  }, [])

  return <p ref={ref} className="shiren-typed" aria-label={text}><span aria-hidden="true">{text.slice(0, count)}</span></p>
}

function Section1({ onSelect, discordUrl, skipIntroDelay = false, isInitialLoad = true }: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  // Artwork list is bundled at build time for static hosting.
  const [featuredImages] = useState<string[]>(featuredArtwork)
  const [currentImageIndex, setCurrentImageIndex] = useState<number>(0)

  // ScrollReveal refs
  const homeRef = useRef<HTMLDivElement>(null)
  const statsRef = useRef<HTMLDivElement>(null)
  const nftCardRef = useRef<HTMLDivElement>(null)
  const beamEndRef = useRef<HTMLDivElement>(null)
  const playerInlineRef = useRef<HTMLDivElement>(null)
  const playerAbsRef = useRef<HTMLDivElement>(null)

  // Slideshow interval (10 seconds)
  useEffect(() => {
    if (!featuredImages || featuredImages.length <= 1) return
    const iv = setInterval(() => {
      setCurrentImageIndex((i) => (i + 1) % featuredImages.length)
    }, 10_000)
    return () => clearInterval(iv)
  }, [featuredImages])
  // Scroll reveal disabled: scrollreveal dependency removed for bundle size.
  // ponytail: reveal animations now handled by existing CSS/framer; re-add lib only if richer choreography needed.

  return (
    <div className="shiren-home">
      {/* <Frame /> removed as requested */}
      {/* Loading is handled at the page level to control initial handoff; do not render Loading here */}

      <div className="shiren-home-inner">
        <div ref={containerRef} className="shiren-home-main">

          <div className="shiren-hero">
            <div className="shiren-hero-grid">
              <div className="shiren-intro" ref={homeRef}>
                <p className="shiren-eyebrow">SHIREN / SOON ON RISE MAINNET</p>
                <h1>SHIREN<span className="shiren-period">.</span></h1>
                <p className="shiren-lede">A collection shaped by art, community, and life on RISE.</p>
                <div className="shiren-actions">
                  <button type="button" onClick={() => onSelect?.('pass')}>Explore collection <span aria-hidden="true">↗</span></button>
                  <a href={discordUrl ?? '#'} target="_blank" rel="noopener noreferrer">Join community <span aria-hidden="true">↗</span></a>
                </div>

              </div>
              <figure className="shiren-feature" ref={nftCardRef}>
                <img
                  src={featuredImages[currentImageIndex] ?? '/SHIREN%20NFT/felixnew.png'}
                  alt="Featured SHIREN artwork"
                  loading="eager"
                  fetchPriority="high"
                  decoding="async"
                />
                <figcaption><span>Featured artwork</span><span>SHIREN / 2,222</span></figcaption>
              </figure>
            </div>
          </div>
        </div>
      </div>
      <section className="shiren-bottom" aria-label="About SHIREN">
        <span>END OF 2026</span>
        <TypedTagline />
      </section>
    </div>
  )
}

export default Section1
