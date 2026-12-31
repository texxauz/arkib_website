'use client'

import { useState, useEffect, useCallback, useRef } from 'react'

interface WrapData {
  totalDrinks: number
  topCocktail: { name: string; count: number } | null
  uniqueCocktails: number
  topCategory: string | null
  totalCovers: number
  avgPartySize: number
  totalTransactions: number
  busiestDayLabel: string | null
  busiestDayTransactions: number
  topDayOfWeek: string | null
  topDayOfWeekPct: number
}

function fmt(n: number) {
  if (n >= 1000) return n.toLocaleString('en-MY')
  return String(n)
}

function useCountUp(target: number, active: boolean, duration = 1400) {
  const [val, setVal] = useState(0)
  useEffect(() => {
    if (!active) { setVal(0); return }
    let start: number | null = null
    let raf: number
    const step = (ts: number) => {
      if (!start) start = ts
      const prog = Math.min((ts - start) / duration, 1)
      const ease = 1 - Math.pow(1 - prog, 3)
      setVal(Math.round(ease * target))
      if (prog < 1) raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [active, target, duration])
  return val
}

// Reusable frosted glass card — text sits here, photo shows around it
function GlassCard({ children, style }: { children: React.ReactNode; style?: React.CSSProperties }) {
  return (
    <div style={{
      background: 'rgba(8,6,14,0.68)',
      backdropFilter: 'blur(20px)',
      WebkitBackdropFilter: 'blur(20px)',
      border: '1px solid rgba(255,255,255,0.08)',
      borderRadius: 24,
      padding: '28px 24px',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      width: 'calc(100% - 48px)',
      ...style,
    }}>
      {children}
    </div>
  )
}

function SlideIntro({ active }: { active: boolean }) {
  const [show, setShow] = useState(false)
  useEffect(() => { if (active) { setTimeout(() => setShow(true), 100) } else { setShow(false) } }, [active])
  return (
    <div className="slide-bg" style={{ backgroundImage: 'url(/wrap/tiger-coaster.png)', backgroundSize: 'cover', backgroundPosition: 'center' }}>
      <div className="abs-overlay" style={{ background: 'rgba(0,0,0,0.38)' }} />
      <div className={`slide-content transition-all duration-700 ${show ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}>
        <GlassCard>
          <div className="eyebrow" style={{ color: '#8B5CF6' }}>Arkib Bar</div>
          <h1 className="text-5xl font-black text-white leading-tight mt-3 mb-2 text-center">
            2026<br />
            <span className="text-transparent bg-clip-text" style={{ backgroundImage: 'linear-gradient(135deg, #8B5CF6, #EC4899)' }}>
              Wrapped
            </span>
          </h1>
          <p className="text-[#C4C2CC] text-base mt-3 text-center">What a year it's been.</p>
        </GlassCard>
      </div>
      <div className="absolute bottom-10 text-white text-xs tracking-widest uppercase animate-pulse" style={{ zIndex: 2, textShadow: '0 1px 6px rgba(0,0,0,1)' }}>tap to continue</div>
    </div>
  )
}

function SlideGuests({ data, active }: { data: WrapData; active: boolean }) {
  const count = useCountUp(data.totalCovers, active)
  const [show, setShow] = useState(false)
  useEffect(() => { if (active) { setTimeout(() => setShow(true), 100) } else { setShow(false) } }, [active])
  return (
    <div className="slide-bg" style={{ backgroundImage: 'url(/wrap/bar-interior.jpg)', backgroundSize: 'cover', backgroundPosition: 'center' }}>
      <div className="abs-overlay" style={{ background: 'rgba(0,0,0,0.42)' }} />
      <div className={`slide-content transition-all duration-700 ${show ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}>
        <GlassCard>
          <div className="eyebrow">This year</div>
          <div className="big-number" style={{ color: '#60A5FA' }}>{fmt(count)}</div>
          <div className="big-label">guests pulled<br />up a chair</div>
          <p className="text-[#C4C2CC] text-sm mt-5 text-center leading-relaxed">
            Every cover was someone's story.<br />Thanks for letting us be part of it.
          </p>
        </GlassCard>
      </div>
    </div>
  )
}

function SlideDrinks({ data, active }: { data: WrapData; active: boolean }) {
  const count = useCountUp(data.totalDrinks, active)
  const [show, setShow] = useState(false)
  useEffect(() => { if (active) { setTimeout(() => setShow(true), 100) } else { setShow(false) } }, [active])
  return (
    <div className="slide-bg" style={{ backgroundImage: 'url(/wrap/brick-wall.jpg)', backgroundSize: 'cover', backgroundPosition: 'center' }}>
      <div className="abs-overlay" style={{ background: 'rgba(0,0,0,0.42)' }} />
      <div className={`slide-content transition-all duration-700 ${show ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}>
        <GlassCard>
          <div className="eyebrow">Poured with love</div>
          <div className="big-number" style={{ backgroundImage: 'linear-gradient(135deg, #8B5CF6, #EC4899)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
            {fmt(count)}
          </div>
          <div className="big-label">drinks crafted<br />this year</div>
          <p className="text-[#C4C2CC] text-sm mt-5 text-center leading-relaxed">
            Shaken, stirred, and poured with intention.
          </p>
        </GlassCard>
      </div>
    </div>
  )
}

function SlideTopCocktail({ data, active }: { data: WrapData; active: boolean }) {
  const count = useCountUp(data.topCocktail?.count ?? 0, active)
  const [show, setShow] = useState(false)
  useEffect(() => { if (active) { setTimeout(() => setShow(true), 100) } else { setShow(false) } }, [active])
  const pct = data.totalDrinks > 0 && data.topCocktail
    ? Math.round((data.topCocktail.count / data.totalDrinks) * 100)
    : 0
  return (
    <div className="slide-bg" style={{ backgroundImage: 'url(/wrap/fu-chuk-barley.png)', backgroundSize: 'cover', backgroundPosition: 'center' }}>
      <div className="abs-overlay" style={{ background: 'linear-gradient(to right, rgba(0,0,0,0.5) 0%, rgba(0,0,0,0.15) 100%)' }} />
      <div className={`slide-content transition-all duration-700 ${show ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`} style={{ justifyContent: 'center', alignItems: 'flex-start' }}>
        <div style={{
          background: 'rgba(8,6,14,0.68)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          border: '1px solid rgba(255,255,255,0.08)',
          borderRadius: 24,
          padding: '28px 20px',
          width: '58%',
          marginLeft: 20,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-start',
        }}>
          <div className="eyebrow" style={{ textAlign: 'left' }}>Cocktail of the year</div>
          <h2 className="text-2xl font-black text-white mt-3 leading-tight" style={{ textAlign: 'left' }}>
            {data.topCocktail?.name ?? '—'}
          </h2>
          <div className="text-[#F59E0B] text-5xl font-black mt-4">{fmt(count)}</div>
          <div className="text-[#9896A4] text-xs mt-1">times ordered</div>
          <div className="mt-4 px-3 py-1.5 rounded-full text-xs font-medium" style={{ background: 'rgba(245,158,11,0.18)', color: '#F59E0B' }}>
            {pct}% of all drinks
          </div>
          <p className="text-[#5A5865] text-xs mt-4">The people have spoken.</p>
        </div>
      </div>
    </div>
  )
}

function SlideBusiestNight({ data, active }: { data: WrapData; active: boolean }) {
  const count = useCountUp(data.busiestDayTransactions, active)
  const [show, setShow] = useState(false)
  useEffect(() => { if (active) { setTimeout(() => setShow(true), 100) } else { setShow(false) } }, [active])
  return (
    <div className="slide-bg" style={{ backgroundImage: 'url(/wrap/bartenders.png)', backgroundSize: 'cover', backgroundPosition: 'center' }}>
      <div className="abs-overlay" style={{ background: 'rgba(0,0,0,0.42)' }} />
      <div className={`slide-content transition-all duration-700 ${show ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}>
        <GlassCard>
          <div className="eyebrow">Wildest night</div>
          <div className="text-[#10B981] text-5xl font-black mt-3">{fmt(count)}</div>
          <div className="big-label" style={{ color: '#10B981' }}>tables in one night</div>
          <div className="mt-6 px-5 py-4 rounded-2xl text-center w-full" style={{ background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.25)' }}>
            <p className="text-white font-bold text-base">{data.busiestDayLabel ?? '—'}</p>
            <p className="text-[#5A5865] text-xs mt-1">The night we did not sit down.</p>
          </div>
          <p className="text-[#9896A4] text-sm mt-5 text-center">The staff still talk about this one.</p>
        </GlassCard>
      </div>
    </div>
  )
}

function SlideTopDay({ data, active }: { data: WrapData; active: boolean }) {
  const [show, setShow] = useState(false)
  useEffect(() => { if (active) { setTimeout(() => setShow(true), 100) } else { setShow(false) } }, [active])
  return (
    <div className="slide-bg" style={{ backgroundImage: 'url(/wrap/bar-tools.jpg)', backgroundSize: 'cover', backgroundPosition: 'center' }}>
      <div className="abs-overlay" style={{ background: 'rgba(0,0,0,0.42)' }} />
      <div className={`slide-content transition-all duration-700 ${show ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}>
        <GlassCard>
          <div className="eyebrow">Your busiest day of the week</div>
          <div className="text-transparent bg-clip-text text-6xl font-black mt-3" style={{ backgroundImage: 'linear-gradient(135deg, #A78BFA, #EC4899)' }}>
            {data.topDayOfWeek ?? '—'}
          </div>
          <p className="text-[#9896A4] text-sm mt-4 text-center">accounted for</p>
          <div className="text-white text-5xl font-black mt-1">{data.topDayOfWeekPct}%</div>
          <p className="text-[#9896A4] text-sm text-center">of all tables this year</p>
          <p className="text-[#5A5865] text-xs mt-6 text-center">If you work {data.topDayOfWeek}s, we see you.</p>
        </GlassCard>
      </div>
    </div>
  )
}

function SlideUniqueCocktails({ data, active }: { data: WrapData; active: boolean }) {
  const count = useCountUp(data.uniqueCocktails, active)
  const [show, setShow] = useState(false)
  useEffect(() => { if (active) { setTimeout(() => setShow(true), 100) } else { setShow(false) } }, [active])
  return (
    <div className="slide-bg" style={{ backgroundImage: 'url(/wrap/bar-tools.jpg)', backgroundSize: 'cover', backgroundPosition: 'center bottom' }}>
      <div className="abs-overlay" style={{ background: 'rgba(0,0,0,0.42)' }} />
      <div className={`slide-content transition-all duration-700 ${show ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}>
        <GlassCard>
          <div className="eyebrow">Our menu in numbers</div>
          <div className="text-[#34D399] text-7xl font-black mt-3">{fmt(count)}</div>
          <div className="big-label">unique drinks<br />made this year</div>
          <p className="text-[#9896A4] text-sm mt-5 text-center leading-relaxed">
            From classics to house specials,<br />no two nights tasted the same.
          </p>
        </GlassCard>
      </div>
    </div>
  )
}

function SlidePartySize({ data, active }: { data: WrapData; active: boolean }) {
  const [show, setShow] = useState(false)
  useEffect(() => { if (active) { setTimeout(() => setShow(true), 100) } else { setShow(false) } }, [active])
  const size = data.avgPartySize
  const vibe = size >= 6 ? 'Big groups, big energy.' : size >= 4 ? 'Your crowd loves a good table.' : size >= 3 ? 'The sweet spot for good conversation.' : 'Intimate and intentional.'
  return (
    <div className="slide-bg" style={{ backgroundImage: 'url(/wrap/party.jpg)', backgroundSize: 'cover', backgroundPosition: 'center top' }}>
      <div className="abs-overlay" style={{ background: 'linear-gradient(to bottom, rgba(0,0,0,0.1) 0%, rgba(0,0,0,0.15) 40%, rgba(0,0,0,0.75) 65%, rgba(0,0,0,0.95) 100%)' }} />
      <div className={`slide-content transition-all duration-700 ${show ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`} style={{ justifyContent: 'flex-end', paddingBottom: 60 }}>
        <div className="eyebrow mb-2">Average party size</div>
        <div className="text-[#F59E0B] text-8xl font-black" style={{ textShadow: '0 2px 20px rgba(0,0,0,1)' }}>{size}</div>
        <div className="big-label" style={{ textShadow: '0 1px 10px rgba(0,0,0,1)' }}>guests per table</div>
        <div className="mt-5 px-5 py-3 rounded-2xl text-sm text-center" style={{ background: 'rgba(245,158,11,0.15)', border: '1px solid rgba(245,158,11,0.3)', color: '#F59E0B', backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)' }}>
          {vibe}
        </div>
        <p className="text-[#C4C2CC] text-xs mt-4 text-center" style={{ textShadow: '0 1px 6px rgba(0,0,0,1)' }}>Every size of crew is welcome here.</p>
      </div>
    </div>
  )
}

function SlideCategory({ data, active }: { data: WrapData; active: boolean }) {
  const [show, setShow] = useState(false)
  useEffect(() => { if (active) { setTimeout(() => setShow(true), 100) } else { setShow(false) } }, [active])
  return (
    <div className="slide-bg" style={{ backgroundImage: 'url(/wrap/bartenders.png)', backgroundSize: 'cover', backgroundPosition: 'center top' }}>
      <div className="abs-overlay" style={{ background: 'rgba(0,0,0,0.42)' }} />
      <div className={`slide-content transition-all duration-700 ${show ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}>
        <GlassCard>
          <div className="eyebrow">Your crowd's flavour</div>
          <div className="text-white text-4xl font-black mt-4 text-center">
            {data.topCategory ?? '—'}
          </div>
          <p className="text-[#9896A4] text-sm mt-3 text-center">were the most ordered<br />category this year</p>
          <div className="mt-6 text-[#5A5865] text-xs text-center">Arkib guests know what they want.</div>
        </GlassCard>
      </div>
    </div>
  )
}

function SlideEvents({ active }: { active: boolean }) {
  const [show, setShow] = useState(false)
  const [revealed, setRevealed] = useState(0)
  useEffect(() => {
    if (active) {
      setTimeout(() => setShow(true), 100)
      const timers = [1, 2, 3, 4, 5].map((n) =>
        setTimeout(() => setRevealed(n), 300 + n * 220)
      )
      return () => timers.forEach(clearTimeout)
    } else {
      setShow(false)
      setRevealed(0)
    }
  }, [active])

  const events = [
    'Private Table Cocktail Pairing',
    'Southside Parlour Guest Shift',
    "Coley's Guest Shift",
    'Modern Peranakan Day Drinking',
    'Day Drinking with Arkib',
  ]

  return (
    <div className="slide-bg" style={{ backgroundImage: 'url(/wrap/tiger-stool.jpg)', backgroundSize: 'cover', backgroundPosition: 'center' }}>
      <div className="abs-overlay" style={{ background: 'rgba(0,0,0,0.44)' }} />
      <div className={`slide-content transition-all duration-700 ${show ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}>
        <GlassCard>
          <div className="eyebrow">We showed up</div>
          <div className="text-white text-xl font-black mt-3 text-center">5 events.<br />One unforgettable year.</div>
          <div className="mt-5 w-full" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {events.map((name, i) => (
              <div key={i} style={{
                transition: 'opacity 0.4s ease, transform 0.4s ease',
                opacity: revealed > i ? 1 : 0,
                transform: revealed > i ? 'translateX(0)' : 'translateX(-16px)',
                background: 'rgba(236,72,153,0.1)',
                border: '1px solid rgba(236,72,153,0.2)',
                padding: '9px 14px', borderRadius: 10,
              }}>
                <span className="text-[#F0EEF6] text-sm font-medium">{name}</span>
              </div>
            ))}
          </div>
          <p className="text-[#5A5865] text-xs mt-5 text-center">The bar came alive beyond the bar.</p>
        </GlassCard>
      </div>
    </div>
  )
}

function SlideBartenders({ active }: { active: boolean }) {
  const [show, setShow] = useState(false)
  useEffect(() => { if (active) { setTimeout(() => setShow(true), 100) } else { setShow(false) } }, [active])
  return (
    <div className="slide-bg" style={{ background: '#0D0D10' }}>
      {/* Split background — Li Wei left, Marcus right */}
      <div style={{ position: 'absolute', inset: 0, display: 'flex' }}>
        <div style={{ flex: 1, backgroundImage: 'url(/wrap/liwei.jpg)', backgroundSize: 'cover', backgroundPosition: 'center top' }}>
          <div style={{ position: 'absolute', inset: 0, width: '50%', background: 'linear-gradient(to right, rgba(0,0,0,0.38) 0%, rgba(0,0,0,0.5) 100%)' }} />
        </div>
        <div style={{ flex: 1, backgroundImage: 'url(/wrap/marcus.jpg)', backgroundSize: 'cover', backgroundPosition: 'center top' }}>
          <div style={{ position: 'absolute', inset: 0, left: '50%', background: 'linear-gradient(to left, rgba(0,0,0,0.38) 0%, rgba(0,0,0,0.5) 100%)' }} />
        </div>
      </div>
      {/* Centre divider line */}
      <div style={{ position: 'absolute', top: 0, bottom: 0, left: '50%', width: 1, background: 'rgba(255,255,255,0.12)', transform: 'translateX(-50%)', zIndex: 2 }} />
      {/* Top label */}
      <div className={`transition-all duration-700 ${show ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-4'}`}
        style={{ position: 'absolute', top: 56, left: 0, right: 0, zIndex: 3, display: 'flex', justifyContent: 'center' }}>
        <div style={{ background: 'rgba(8,6,14,0.72)', backdropFilter: 'blur(16px)', WebkitBackdropFilter: 'blur(16px)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 40, padding: '8px 20px' }}>
          <span style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.25em', textTransform: 'uppercase', color: '#9896A4' }}>The hands behind every glass</span>
        </div>
      </div>
      {/* Bottom name cards */}
      <div className={`transition-all duration-700 delay-200 ${show ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'}`}
        style={{ position: 'absolute', bottom: 60, left: 0, right: 0, zIndex: 3, display: 'flex', gap: 10, padding: '0 20px' }}>
        {[{ name: 'Li Wei', role: 'Bartender' }, { name: 'Marcus', role: 'Bartender' }].map((p) => (
          <div key={p.name} style={{ flex: 1, background: 'rgba(8,6,14,0.72)', backdropFilter: 'blur(16px)', WebkitBackdropFilter: 'blur(16px)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 16, padding: '14px 12px', textAlign: 'center' }}>
            <div style={{ color: '#FFFFFF', fontWeight: 800, fontSize: 18 }}>{p.name}</div>
            <div style={{ color: '#8B5CF6', fontSize: 11, fontWeight: 600, letterSpacing: '0.15em', textTransform: 'uppercase', marginTop: 3 }}>{p.role}</div>
            <div style={{ color: '#5A5865', fontSize: 11, marginTop: 6 }}>Thank you.</div>
          </div>
        ))}
      </div>
    </div>
  )
}

function SlideClosing({ active }: { active: boolean }) {
  const [show, setShow] = useState(false)
  const [showText, setShowText] = useState(false)
  useEffect(() => {
    if (active) {
      setTimeout(() => setShow(true), 100)
      setTimeout(() => setShowText(true), 500)
    } else {
      setShow(false)
      setShowText(false)
    }
  }, [active])
  return (
    <div className="slide-bg" style={{ backgroundImage: 'url(/wrap/stained-glass.jpg)', backgroundSize: 'cover', backgroundPosition: '50% 32%' }}>
      {/* Radial vignette centred on the stained glass window */}
      <div className="abs-overlay" style={{ background: 'radial-gradient(ellipse 80% 60% at 50% 48%, rgba(0,0,0,0.0) 0%, rgba(0,0,0,0.48) 60%, rgba(0,0,0,0.88) 100%)' }} />
      {/* Bottom fade so text sits on dark ground */}
      <div className="abs-overlay" style={{ background: 'linear-gradient(to bottom, transparent 38%, rgba(0,0,0,0.82) 100%)' }} />

      <div className={`slide-content transition-all duration-1000 ${show ? 'opacity-100' : 'opacity-0'}`}
        style={{ justifyContent: 'flex-end', paddingBottom: 52 }}>
        <div className={`transition-all duration-700 ${showText ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'}`}
          style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '100%', padding: '0 32px' }}>

          {/* Gold rule echoing the stained glass colour */}
          <div style={{ width: 48, height: 1, background: 'linear-gradient(to right, transparent, #C9A84C, transparent)', marginBottom: 18 }} />

          <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.35em', textTransform: 'uppercase', color: '#C9A84C', marginBottom: 14 }}>
            Thank you
          </div>

          <h1 style={{ fontSize: 34, fontWeight: 900, color: '#FFFFFF', lineHeight: 1.2, textAlign: 'center', textShadow: '0 2px 20px rgba(0,0,0,0.9)', marginBottom: 4 }}>
            Here's to making
          </h1>
          <h1 style={{ fontSize: 34, fontWeight: 900, lineHeight: 1.2, textAlign: 'center', marginBottom: 20, background: 'linear-gradient(135deg, #C9A84C 0%, #F5D78A 50%, #C9A84C 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
            2027 legendary.
          </h1>

          <p style={{ color: 'rgba(255,255,255,0.72)', fontSize: 13, textAlign: 'center', lineHeight: 1.75, textShadow: '0 1px 10px rgba(0,0,0,1)', maxWidth: 270 }}>
            To every guest, every late night,<br />and every last call —<br />Arkib is nothing without you.
          </p>

          <div style={{ width: 48, height: 1, background: 'linear-gradient(to right, transparent, #C9A84C, transparent)', marginTop: 18, marginBottom: 14 }} />

          <div style={{ fontSize: 10, fontWeight: 600, letterSpacing: '0.35em', textTransform: 'uppercase', color: 'rgba(201,168,76,0.55)' }}>
            arkibbar.com
          </div>
        </div>
      </div>
    </div>
  )
}

export function WrapClient({ data }: { data: WrapData }) {
  const [slide, setSlide] = useState(0)
  const shellRef = useRef<HTMLDivElement>(null)
  const [exporting, setExporting] = useState(false)
  const [exportProgress, setExportProgress] = useState(0) // 0–100
  const TOTAL_SLIDES = 12

  const exportVideo = useCallback(async (e: React.MouseEvent) => {
    e.stopPropagation()
    if (exporting || !shellRef.current) return
    setExporting(true)
    setExportProgress(0)

    const shell = shellRef.current
    const h2c = (await import('html2canvas')).default
    const wait = (ms: number) => new Promise<void>(r => setTimeout(r, ms))

    // Recording canvas (2× for sharpness)
    const canvas = document.createElement('canvas')
    const dpr = 2
    canvas.width = shell.offsetWidth * dpr
    canvas.height = shell.offsetHeight * dpr
    const ctx = canvas.getContext('2d')!

    // Pick best supported mime type
    const mimeType = (MediaRecorder.isTypeSupported('video/mp4;codecs=avc1'))
      ? 'video/mp4;codecs=avc1'
      : (MediaRecorder.isTypeSupported('video/webm;codecs=vp9'))
        ? 'video/webm;codecs=vp9'
        : 'video/webm'

    const stream = canvas.captureStream(30)
    const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 10_000_000 })
    const chunks: Blob[] = []
    recorder.ondataavailable = (ev) => { if (ev.data.size > 0) chunks.push(ev.data) }
    recorder.start(100)

    // Draw img repeatedly for `duration` ms
    const holdFrame = async (img: HTMLImageElement, duration: number) => {
      const end = Date.now() + duration
      while (Date.now() < end) {
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
        await new Promise<void>(r => { requestAnimationFrame(() => r()) })
      }
    }

    // Fade to black over `duration` ms
    const fadeOut = async (img: HTMLImageElement, duration = 220) => {
      const steps = 12
      for (let i = 0; i <= steps; i++) {
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
        ctx.fillStyle = `rgba(0,0,0,${(i / steps).toFixed(2)})`
        ctx.fillRect(0, 0, canvas.width, canvas.height)
        await new Promise<void>(r => { requestAnimationFrame(() => r()) })
        await wait(duration / steps)
      }
    }

    for (let i = 0; i < TOTAL_SLIDES; i++) {
      setSlide(i)
      setExportProgress(Math.round((i / TOTAL_SLIDES) * 90))
      await wait(900) // let slide animations settle

      const sc = await h2c(shell, {
        useCORS: true, allowTaint: true, scale: dpr,
        width: shell.offsetWidth, height: shell.offsetHeight,
        backgroundColor: '#0D0D10',
        ignoreElements: (el) => el.classList.contains('export-hide'),
      })

      const img = new Image()
      img.src = sc.toDataURL('image/jpeg', 0.92)
      await new Promise<void>(r => { img.onload = () => r() })

      await holdFrame(img, 2200)
      if (i < TOTAL_SLIDES - 1) await fadeOut(img)
    }

    recorder.stop()
    await new Promise<void>(r => { recorder.onstop = () => r() })
    setExportProgress(95)

    const ext = mimeType.startsWith('video/mp4') ? 'mp4' : 'webm'
    const blob = new Blob(chunks, { type: mimeType })
    const file = new File([blob], `arkib-2026-wrapped.${ext}`, { type: mimeType })

    try {
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: 'Arkib 2026 Wrapped' })
      } else {
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url; a.download = file.name; a.click()
        URL.revokeObjectURL(url)
      }
    } catch { /* user cancelled share */ }

    setExportProgress(100)
    setSlide(0)
    setTimeout(() => { setExporting(false); setExportProgress(0) }, 600)
  }, [exporting])

  const slides = [
    <SlideIntro key="intro" active={slide === 0} />,
    <SlideGuests key="guests" data={data} active={slide === 1} />,
    <SlideDrinks key="drinks" data={data} active={slide === 2} />,
    <SlideTopCocktail key="top" data={data} active={slide === 3} />,
    <SlideBusiestNight key="busiest" data={data} active={slide === 4} />,
    <SlideTopDay key="topday" data={data} active={slide === 5} />,
    <SlideUniqueCocktails key="unique" data={data} active={slide === 6} />,
    <SlidePartySize key="party" data={data} active={slide === 7} />,
    <SlideCategory key="category" data={data} active={slide === 8} />,
    <SlideEvents key="events" active={slide === 9} />,
    <SlideBartenders key="bartenders" active={slide === 10} />,
    <SlideClosing key="closing" active={slide === 11} />,
  ]

  const next = useCallback(() => setSlide(s => Math.min(s + 1, slides.length - 1)), [slides.length])
  const prev = useCallback(() => setSlide(s => Math.max(s - 1, 0)), [])

  const handleClick = (e: React.MouseEvent) => {
    const { clientX, currentTarget } = e
    if (clientX < currentTarget.clientWidth / 2) prev()
    else next()
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === ' ') next()
      if (e.key === 'ArrowLeft') prev()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [next, prev])

  return (
    <>
      <style>{`
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { background: #0D0D10; display: flex; align-items: center; justify-content: center; min-height: 100vh; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; }
        .wrap-shell {
          position: relative; width: 390px; height: 844px; max-height: 100vh;
          overflow: hidden; border-radius: 32px; cursor: pointer; user-select: none;
          box-shadow: 0 40px 120px rgba(139,92,246,0.25), 0 0 0 1px rgba(255,255,255,0.05);
        }
        @media (max-width: 430px) {
          .wrap-shell { width: 100vw; height: 100dvh; border-radius: 0; }
          body { padding: 0; }
        }
        .slide-bg { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; }
        .abs-overlay { position: absolute; inset: 0; }
        .slide-content {
          position: relative; z-index: 1;
          display: flex; flex-direction: column; align-items: center; justify-content: center;
          padding: 32px 24px; text-align: center; width: 100%; height: 100%;
        }
        .eyebrow { font-size: 11px; font-weight: 600; letter-spacing: 0.25em; text-transform: uppercase; color: #9896A4; margin-bottom: 4px; }
        .big-number { font-size: 72px; font-weight: 900; line-height: 1; color: #8B5CF6; margin-top: 12px; }
        .big-label { font-size: 22px; font-weight: 700; color: #F0EEF6; margin-top: 8px; line-height: 1.3; }
        .progress-bar { position: absolute; top: 0; left: 0; right: 0; display: flex; gap: 4px; padding: 16px 16px 0; z-index: 10; }
        .progress-segment { flex: 1; height: 3px; border-radius: 2px; background: rgba(255,255,255,0.2); overflow: hidden; }
        .progress-fill { height: 100%; border-radius: 2px; background: white; transition: width 0.3s ease; }
      `}</style>

      <div className="wrap-shell" ref={shellRef} onClick={handleClick}>
        <div className={`progress-bar export-hide`}>
          {slides.map((_, i) => (
            <div key={i} className="progress-segment">
              <div className="progress-fill" style={{ width: i < slide ? '100%' : i === slide ? '60%' : '0%' }} />
            </div>
          ))}
        </div>

        {slides.map((s, i) => (
          <div key={i} style={{
            position: 'absolute', inset: 0,
            transition: 'opacity 0.4s ease, transform 0.4s ease',
            opacity: i === slide ? 1 : 0,
            transform: i === slide ? 'scale(1)' : i < slide ? 'scale(0.95)' : 'scale(1.02)',
            pointerEvents: i === slide ? 'auto' : 'none',
          }}>
            {s}
          </div>
        ))}

        {/* Export video button — hidden during export so it doesn't appear in the recording */}
        {!exporting && (
          <button
            className="export-hide"
            onClick={exportVideo}
            style={{
              position: 'absolute', top: 14, right: 16, zIndex: 20,
              background: 'rgba(8,6,14,0.65)', backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)',
              border: '1px solid rgba(255,255,255,0.12)', borderRadius: 40,
              padding: '7px 14px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6,
              color: '#FFFFFF', fontSize: 11, fontWeight: 600, letterSpacing: '0.08em',
            }}
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2" ry="2"/>
            </svg>
            Export Video
          </button>
        )}

        {/* Full-screen export progress overlay */}
        {exporting && (
          <div className="export-hide" style={{
            position: 'absolute', inset: 0, zIndex: 30,
            display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
            background: 'rgba(0,0,0,0.0)', pointerEvents: 'none',
          }}>
            {/* Pill at top */}
            <div style={{
              position: 'absolute', bottom: 100,
              background: 'rgba(8,6,14,0.82)', backdropFilter: 'blur(16px)', WebkitBackdropFilter: 'blur(16px)',
              border: '1px solid rgba(255,255,255,0.1)', borderRadius: 40,
              padding: '12px 20px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, width: 220,
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#8B5CF6" strokeWidth="2.5" style={{ animation: 'spin 1.2s linear infinite', flexShrink: 0 }}>
                  <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/>
                </svg>
                <span style={{ color: '#FFFFFF', fontSize: 12, fontWeight: 600 }}>
                  {exportProgress < 95 ? `Recording slide ${Math.ceil((exportProgress / 90) * 12)} of 12…` : 'Finishing up…'}
                </span>
              </div>
              {/* Progress bar */}
              <div style={{ width: '100%', height: 3, background: 'rgba(255,255,255,0.1)', borderRadius: 2, overflow: 'hidden' }}>
                <div style={{ height: '100%', background: 'linear-gradient(to right, #8B5CF6, #EC4899)', borderRadius: 2, width: `${exportProgress}%`, transition: 'width 0.4s ease' }} />
              </div>
              <span style={{ color: '#5A5865', fontSize: 10 }}>Keep this screen open</span>
            </div>
          </div>
        )}

        <style>{`
          @keyframes spin { from { transform: rotate(0deg) } to { transform: rotate(360deg) } }
        `}</style>

        <div className="export-hide" style={{ position: 'absolute', bottom: 28, left: 0, right: 0, display: 'flex', justifyContent: 'center', gap: 6, zIndex: 10 }}>
          {slides.map((_, i) => (
            <div key={i} onClick={e => { e.stopPropagation(); setSlide(i) }} style={{
              width: i === slide ? 20 : 6, height: 6, borderRadius: 3,
              background: i === slide ? '#8B5CF6' : 'rgba(255,255,255,0.25)',
              transition: 'all 0.3s ease', cursor: 'pointer',
            }} />
          ))}
        </div>
      </div>
    </>
  )
}
