'use client'

import { useState, useEffect, useCallback } from 'react'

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

function SlideIntro({ active }: { active: boolean }) {
  const [show, setShow] = useState(false)
  useEffect(() => { if (active) { setTimeout(() => setShow(true), 100) } else { setShow(false) } }, [active])
  return (
    <div className="slide-bg" style={{
      backgroundImage: 'url(/wrap/tiger-coaster.png)',
      backgroundSize: 'cover', backgroundPosition: 'center',
    }}>
      <div className="absolute inset-0" style={{ background: 'linear-gradient(160deg, rgba(13,13,16,0.75) 0%, rgba(26,10,46,0.82) 50%, rgba(13,13,16,0.75) 100%)' }} />
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {[...Array(20)].map((_, i) => (
          <div key={i} className="particle" style={{
            left: `${(i * 37 + 11) % 100}%`,
            top: `${(i * 53 + 7) % 100}%`,
            animationDelay: `${(i * 0.3) % 3}s`,
            animationDuration: `${3 + (i % 4)}s`,
            width: `${2 + (i % 3)}px`,
            height: `${2 + (i % 3)}px`,
            opacity: 0.3 + (i % 5) * 0.1,
          }} />
        ))}
      </div>
      <div className={`slide-content transition-all duration-700 ${show ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}>
        <div className="text-6xl mb-6">🍸</div>
        <div className="text-[#8B5CF6] text-sm font-semibold tracking-[0.3em] uppercase mb-4">Arkib Bar</div>
        <h1 className="text-5xl font-black text-white leading-tight mb-4">
          2026<br />
          <span className="text-transparent bg-clip-text" style={{ backgroundImage: 'linear-gradient(135deg, #8B5CF6, #EC4899)' }}>
            Wrapped
          </span>
        </h1>
        <p className="text-[#9896A4] text-lg mt-4">What a year it's been.</p>
      </div>
      <div className="absolute bottom-10 text-[#5A5865] text-xs tracking-widest uppercase animate-pulse">tap to continue</div>
    </div>
  )
}

function SlideGuests({ data, active }: { data: WrapData; active: boolean }) {
  const count = useCountUp(data.totalCovers, active)
  const [show, setShow] = useState(false)
  useEffect(() => { if (active) { setTimeout(() => setShow(true), 100) } else { setShow(false) } }, [active])
  return (
    <div className="slide-bg" style={{ backgroundImage: 'url(/wrap/bar-interior.jpg)', backgroundSize: 'cover', backgroundPosition: 'center' }}>
      <div className="absolute inset-0" style={{ background: 'linear-gradient(160deg, rgba(10,22,40,0.88) 0%, rgba(13,13,16,0.82) 100%)' }} />
      <div className={`slide-content transition-all duration-700 ${show ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}>
        <div className="eyebrow">This year</div>
        <div className="big-number" style={{ color: '#60A5FA' }}>{fmt(count)}</div>
        <div className="big-label">guests pulled<br />up a chair</div>
        <p className="text-[#9896A4] text-sm mt-6 max-w-xs text-center leading-relaxed">
          Every cover was someone's story.<br />Thanks for letting us be part of it.
        </p>
        <div className="mt-10 text-4xl">🪑🪑🪑</div>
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
      <div className="absolute inset-0" style={{ background: 'rgba(10,5,20,0.82)' }} />
      <div className={`slide-content transition-all duration-700 ${show ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}>
        <div className="eyebrow">Poured with love</div>
        <div className="big-number" style={{ backgroundImage: 'linear-gradient(135deg, #8B5CF6, #EC4899)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
          {fmt(count)}
        </div>
        <div className="big-label">drinks crafted<br />this year</div>
        <p className="text-[#9896A4] text-sm mt-6 text-center leading-relaxed">
          Shaken, stirred, and poured with intention.
        </p>
        <div className="mt-10 text-5xl">🍹</div>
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
      <div className="absolute inset-0" style={{ background: 'linear-gradient(to right, rgba(13,13,16,0.97) 55%, rgba(13,13,16,0.4) 100%)' }} />
      <div className={`slide-content transition-all duration-700 ${show ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`} style={{ alignItems: 'flex-start', paddingLeft: 32 }}>
        <div className="eyebrow" style={{ textAlign: 'left' }}>🏆 Cocktail of the year</div>
        <div className="mt-5 text-4xl">🥇</div>
        <h2 className="text-3xl font-black text-white mt-4 leading-tight" style={{ maxWidth: 200, textAlign: 'left' }}>
          {data.topCocktail?.name ?? '—'}
        </h2>
        <div className="mt-5 text-[#F59E0B] text-6xl font-black">{fmt(count)}</div>
        <div className="text-[#9896A4] text-sm" style={{ textAlign: 'left' }}>times ordered</div>
        <div className="mt-4 px-4 py-2 rounded-full text-sm font-medium" style={{ background: 'rgba(245,158,11,0.15)', color: '#F59E0B', display: 'inline-block' }}>
          {pct}% of all drinks
        </div>
        <p className="text-[#5A5865] text-xs mt-5" style={{ textAlign: 'left' }}>The people have spoken.</p>
      </div>
    </div>
  )
}

function SlideBusiestNight({ data, active }: { data: WrapData; active: boolean }) {
  const count = useCountUp(data.busiestDayTransactions, active)
  const [show, setShow] = useState(false)
  useEffect(() => { if (active) { setTimeout(() => setShow(true), 100) } else { setShow(false) } }, [active])
  return (
    <div className="slide-bg" style={{ background: 'linear-gradient(160deg, #0a1a0a 0%, #0D0D10 60%)' }}>
      <div className={`slide-content transition-all duration-700 ${show ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}>
        <div className="eyebrow">🔥 Wildest night</div>
        <div className="mt-8 text-5xl">🌙</div>
        <div className="mt-6 text-[#10B981] text-5xl font-black">{fmt(count)}</div>
        <div className="text-[#9896A4] text-sm mb-6">tables in one night</div>
        <div className="px-6 py-4 rounded-2xl text-center" style={{ background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.2)' }}>
          <p className="text-white font-bold text-lg">{data.busiestDayLabel ?? '—'}</p>
          <p className="text-[#5A5865] text-xs mt-1">The night we did not sit down.</p>
        </div>
        <p className="text-[#9896A4] text-sm mt-8 text-center">The staff still talk about this one.</p>
      </div>
    </div>
  )
}

function SlideTopDay({ data, active }: { data: WrapData; active: boolean }) {
  const [show, setShow] = useState(false)
  useEffect(() => { if (active) { setTimeout(() => setShow(true), 100) } else { setShow(false) } }, [active])
  const dayEmoji: Record<string, string> = {
    Monday: '😤', Tuesday: '🌮', Wednesday: '🐪', Thursday: '⚡',
    Friday: '🔥', Saturday: '🎉', Sunday: '😎',
  }
  const emoji = data.topDayOfWeek ? (dayEmoji[data.topDayOfWeek] ?? '📅') : '📅'
  return (
    <div className="slide-bg" style={{ background: 'linear-gradient(160deg, #100a1a 0%, #0D0D10 60%)' }}>
      <div className={`slide-content transition-all duration-700 ${show ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}>
        <div className="eyebrow">Your busiest day of the week</div>
        <div className="mt-6 text-7xl">{emoji}</div>
        <div className="mt-6 text-transparent bg-clip-text text-5xl font-black" style={{ backgroundImage: 'linear-gradient(135deg, #A78BFA, #EC4899)' }}>
          {data.topDayOfWeek ?? '—'}
        </div>
        <p className="text-[#9896A4] text-sm mt-3 text-center">accounted for</p>
        <div className="text-white text-4xl font-black mt-1">{data.topDayOfWeekPct}%</div>
        <p className="text-[#9896A4] text-sm text-center">of all tables this year</p>
        <p className="text-[#5A5865] text-xs mt-8 text-center">If you work {data.topDayOfWeek}s, we see you.</p>
      </div>
    </div>
  )
}

function SlideUniqueCocktails({ data, active }: { data: WrapData; active: boolean }) {
  const count = useCountUp(data.uniqueCocktails, active)
  const [show, setShow] = useState(false)
  useEffect(() => { if (active) { setTimeout(() => setShow(true), 100) } else { setShow(false) } }, [active])
  return (
    <div className="slide-bg" style={{ background: 'linear-gradient(160deg, #0a1010 0%, #0D0D10 60%)' }}>
      <div className={`slide-content transition-all duration-700 ${show ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}>
        <div className="eyebrow">Our menu in numbers</div>
        <div className="mt-6 text-6xl">📋</div>
        <div className="mt-5 text-[#34D399] text-7xl font-black">{fmt(count)}</div>
        <div className="big-label">unique drinks<br />made this year</div>
        <p className="text-[#9896A4] text-sm mt-6 text-center leading-relaxed max-w-xs">
          From classics to house specials,<br />no two nights tasted the same.
        </p>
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
    <div className="slide-bg" style={{ background: 'linear-gradient(160deg, #0a0a1a 0%, #0D0D10 60%)' }}>
      <div className={`slide-content transition-all duration-700 ${show ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}>
        <div className="eyebrow">Average party size</div>
        <div className="mt-6 text-5xl">👥</div>
        <div className="mt-5 text-[#F59E0B] text-8xl font-black">{size}</div>
        <div className="big-label">guests per table</div>
        <div className="mt-6 px-5 py-3 rounded-2xl text-sm text-center" style={{ background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.2)', color: '#F59E0B' }}>
          {vibe}
        </div>
        <p className="text-[#5A5865] text-xs mt-6 text-center">Every size of crew is welcome here.</p>
      </div>
    </div>
  )
}

function SlideCategory({ data, active }: { data: WrapData; active: boolean }) {
  const [show, setShow] = useState(false)
  useEffect(() => { if (active) { setTimeout(() => setShow(true), 100) } else { setShow(false) } }, [active])
  const catEmoji: Record<string, string> = {
    'House Cocktails': '🍹', 'Classic Cocktails': '🥂', 'Beer': '🍺',
    'Wine': '🍷', 'Whisky': '🥃', 'Food': '🍽️', 'Mocktails': '🧃', 'Others': '✨',
  }
  const emoji = data.topCategory ? (catEmoji[data.topCategory] ?? '🍸') : '🍸'
  return (
    <div className="slide-bg" style={{ background: 'linear-gradient(160deg, #0a1010 0%, #0D0D10 60%)' }}>
      <div className={`slide-content transition-all duration-700 ${show ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}>
        <div className="eyebrow">Your crowd's flavour</div>
        <div className="mt-6 text-7xl">{emoji}</div>
        <div className="mt-6 text-white text-3xl font-black text-center">
          {data.topCategory ?? '—'}
        </div>
        <p className="text-[#9896A4] text-sm mt-3 text-center">were the most ordered<br />category this year</p>
        <div className="mt-8 text-[#5A5865] text-xs text-center">Arkib guests know what they want.</div>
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
    { name: 'Private Table Cocktail Pairing', emoji: '🍽️' },
    { name: 'Southside Parlour Guest Shift', emoji: '🎪' },
    { name: "Coley's Guest Shift", emoji: '🤝' },
    { name: 'Modern Peranakan Day Drinking', emoji: '🌺' },
    { name: 'Day Drinking with Arkib', emoji: '☀️' },
  ]

  return (
    <div className="slide-bg" style={{ backgroundImage: 'url(/wrap/tiger-stool.jpg)', backgroundSize: 'cover', backgroundPosition: 'center' }}>
      <div className="absolute inset-0" style={{ background: 'rgba(10,5,15,0.86)' }} />
      <div className={`slide-content transition-all duration-700 ${show ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}>
        <div className="eyebrow">We showed up</div>
        <div className="mt-2 text-5xl">🎭</div>
        <div className="mt-3 text-white text-2xl font-black">5 events.<br />One unforgettable year.</div>
        <div className="mt-6 w-full max-w-xs space-y-2.5">
          {events.map((e, i) => (
            <div
              key={i}
              style={{
                transition: 'opacity 0.4s ease, transform 0.4s ease',
                opacity: revealed > i ? 1 : 0,
                transform: revealed > i ? 'translateX(0)' : 'translateX(-16px)',
                background: 'rgba(236,72,153,0.08)',
                border: '1px solid rgba(236,72,153,0.15)',
                display: 'flex', alignItems: 'center', gap: '12px',
                padding: '10px 16px', borderRadius: '12px',
              }}
            >
              <span className="text-xl flex-shrink-0">{e.emoji}</span>
              <span className="text-[#F0EEF6] text-sm font-medium leading-tight">{e.name}</span>
            </div>
          ))}
        </div>
        <p className="text-[#5A5865] text-xs mt-6 text-center">The bar came alive beyond the bar.</p>
      </div>
    </div>
  )
}

function SlideClosing({ active }: { active: boolean }) {
  const [show, setShow] = useState(false)
  useEffect(() => { if (active) { setTimeout(() => setShow(true), 100) } else { setShow(false) } }, [active])
  return (
    <div className="slide-bg" style={{ backgroundImage: 'url(/wrap/bar-interior.jpg)', backgroundSize: 'cover', backgroundPosition: 'center' }}>
      <div className="absolute inset-0" style={{ background: 'linear-gradient(160deg, rgba(13,13,16,0.92) 0%, rgba(26,10,46,0.90) 50%, rgba(13,13,16,0.92) 100%)' }} />
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {[...Array(30)].map((_, i) => (
          <div key={i} className="particle" style={{
            left: `${(i * 41 + 13) % 100}%`,
            top: `${(i * 59 + 17) % 100}%`,
            animationDelay: `${(i * 0.2) % 3}s`,
            animationDuration: `${2 + (i % 3)}s`,
            width: `${1 + (i % 3)}px`,
            height: `${1 + (i % 3)}px`,
            opacity: 0.4 + (i % 5) * 0.1,
            background: i % 3 === 0 ? '#EC4899' : i % 3 === 1 ? '#8B5CF6' : '#F59E0B',
          }} />
        ))}
      </div>
      <div className={`slide-content transition-all duration-700 ${show ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}>
        <div className="text-6xl mb-6">🥂</div>
        <div className="text-[#8B5CF6] text-sm font-semibold tracking-[0.3em] uppercase mb-4">Thank you</div>
        <h1 className="text-4xl font-black text-white leading-tight text-center px-4">
          Here's to making
          <span className="text-transparent bg-clip-text block" style={{ backgroundImage: 'linear-gradient(135deg, #8B5CF6, #EC4899)' }}>
            2027 legendary.
          </span>
        </h1>
        <p className="text-[#9896A4] text-sm mt-8 text-center max-w-xs leading-relaxed px-4">
          To every guest, every staff member, every late night and every last call — Arkib is nothing without you.
        </p>
        <div className="mt-10 text-[#5A5865] text-xs tracking-widest uppercase">arkibbar.com</div>
      </div>
    </div>
  )
}

export function WrapClient({ data }: { data: WrapData }) {
  const [slide, setSlide] = useState(0)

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
    <SlideClosing key="closing" active={slide === 10} />,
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
          position: relative;
          width: 390px;
          height: 844px;
          max-height: 100vh;
          overflow: hidden;
          border-radius: 32px;
          box-shadow: 0 40px 120px rgba(139,92,246,0.25), 0 0 0 1px rgba(255,255,255,0.05);
          cursor: pointer;
          user-select: none;
        }
        @media (max-width: 430px) {
          .wrap-shell { width: 100vw; height: 100dvh; border-radius: 0; }
          body { padding: 0; }
        }
        .slide-bg {
          position: absolute; inset: 0;
          display: flex; flex-direction: column;
          align-items: center; justify-content: center;
        }
        .slide-content {
          display: flex; flex-direction: column;
          align-items: center; justify-content: center;
          padding: 32px 24px; text-align: center; width: 100%;
        }
        .eyebrow {
          font-size: 11px; font-weight: 600; letter-spacing: 0.25em;
          text-transform: uppercase; color: #5A5865; margin-bottom: 4px;
        }
        .big-number {
          font-size: 72px; font-weight: 900; line-height: 1;
          color: #8B5CF6; margin-top: 12px;
        }
        .big-label {
          font-size: 22px; font-weight: 700; color: #F0EEF6;
          margin-top: 8px; line-height: 1.3;
        }
        .progress-bar {
          position: absolute; top: 0; left: 0; right: 0;
          display: flex; gap: 4px; padding: 16px 16px 0;
          z-index: 10;
        }
        .progress-segment {
          flex: 1; height: 3px; border-radius: 2px; background: rgba(255,255,255,0.15); overflow: hidden;
        }
        .progress-fill {
          height: 100%; border-radius: 2px; background: white;
          transition: width 0.3s ease;
        }
        .particle {
          position: absolute; border-radius: 50%; background: #8B5CF6;
          animation: twinkle ease-in-out infinite;
        }
        @keyframes twinkle {
          0%, 100% { opacity: 0; transform: scale(0.5); }
          50% { opacity: 1; transform: scale(1); }
        }
      `}</style>

      <div className="wrap-shell" onClick={handleClick}>
        <div className="progress-bar">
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

        <div style={{ position: 'absolute', bottom: 28, left: 0, right: 0, display: 'flex', justifyContent: 'center', gap: 6, zIndex: 10 }}>
          {slides.map((_, i) => (
            <div key={i} onClick={e => { e.stopPropagation(); setSlide(i) }} style={{
              width: i === slide ? 20 : 6, height: 6, borderRadius: 3,
              background: i === slide ? '#8B5CF6' : 'rgba(255,255,255,0.2)',
              transition: 'all 0.3s ease', cursor: 'pointer',
            }} />
          ))}
        </div>
      </div>
    </>
  )
}
