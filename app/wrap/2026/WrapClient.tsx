'use client'

import { useState, useEffect, useCallback } from 'react'

interface WrapData {
  totalDrinks: number
  topCocktail: { name: string; count: number } | null
  topCategory: string | null
  totalCovers: number
  totalTransactions: number
  busiestDayLabel: string | null
  busiestDayTransactions: number
  cashPct: number
  cardPct: number
  qrPct: number
  topMethod: string
  totalMembers: number
  newMembersThisYear: number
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

// Individual slide components

function SlideIntro({ active }: { active: boolean }) {
  const [show, setShow] = useState(false)
  useEffect(() => { if (active) { setTimeout(() => setShow(true), 100) } else { setShow(false) } }, [active])
  return (
    <div className="slide-bg" style={{ background: 'linear-gradient(160deg, #0D0D10 0%, #1a0a2e 50%, #0D0D10 100%)' }}>
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {[...Array(20)].map((_, i) => (
          <div key={i} className="particle" style={{
            left: `${Math.random() * 100}%`,
            top: `${Math.random() * 100}%`,
            animationDelay: `${i * 0.3}s`,
            animationDuration: `${3 + Math.random() * 4}s`,
            width: `${2 + Math.random() * 3}px`,
            height: `${2 + Math.random() * 3}px`,
            opacity: 0.3 + Math.random() * 0.5,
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
    <div className="slide-bg" style={{ background: 'linear-gradient(160deg, #0a1628 0%, #0D0D10 60%)' }}>
      <div className={`slide-content transition-all duration-700 ${show ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}>
        <div className="eyebrow">This year</div>
        <div className="big-number" style={{ color: '#60A5FA' }}>{fmt(count)}</div>
        <div className="big-label">guests pulled<br />up a chair</div>
        <p className="text-[#9896A4] text-sm mt-6 max-w-xs text-center leading-relaxed">
          Every cover was someone's story.<br />Thanks for letting us be part of it.
        </p>
        <div className="mt-10 flex gap-4">
          {['🪑', '🪑', '🪑'].map((e, i) => (
            <span key={i} className="text-3xl" style={{ animationDelay: `${i * 0.2}s`, animation: active ? 'bounce 1s ease infinite' : 'none' }}>{e}</span>
          ))}
        </div>
      </div>
    </div>
  )
}

function SlideDrinks({ data, active }: { data: WrapData; active: boolean }) {
  const count = useCountUp(data.totalDrinks, active)
  const [show, setShow] = useState(false)
  useEffect(() => { if (active) { setTimeout(() => setShow(true), 100) } else { setShow(false) } }, [active])
  return (
    <div className="slide-bg" style={{ background: 'linear-gradient(160deg, #1a0a2e 0%, #0D0D10 60%)' }}>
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
    <div className="slide-bg" style={{ background: 'linear-gradient(160deg, #1a1000 0%, #0D0D10 60%)' }}>
      <div className={`slide-content transition-all duration-700 ${show ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}>
        <div className="eyebrow">🏆 Cocktail of the year</div>
        <div className="mt-6 text-5xl">🥇</div>
        <h2 className="text-3xl font-black text-white mt-5 text-center leading-tight px-6">
          {data.topCocktail?.name ?? '—'}
        </h2>
        <div className="mt-6 text-[#F59E0B] text-6xl font-black">{fmt(count)}</div>
        <div className="text-[#9896A4] text-sm">times ordered</div>
        <div className="mt-5 px-5 py-3 rounded-full text-sm font-medium" style={{ background: 'rgba(245,158,11,0.15)', color: '#F59E0B' }}>
          {pct}% of all drinks this year
        </div>
        <p className="text-[#5A5865] text-xs mt-6 text-center">The people have spoken.</p>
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

function SlideHowTheyPaid({ data, active }: { data: WrapData; active: boolean }) {
  const [show, setShow] = useState(false)
  const [barReady, setBarReady] = useState(false)
  useEffect(() => {
    if (active) {
      setTimeout(() => setShow(true), 100)
      setTimeout(() => setBarReady(true), 500)
    } else { setShow(false); setBarReady(false) }
  }, [active])
  const methods = [
    { label: 'Cash', pct: data.cashPct, color: '#10B981', emoji: '💵' },
    { label: 'Card', pct: data.cardPct, color: '#3B82F6', emoji: '💳' },
    { label: 'QR', pct: data.qrPct, color: '#8B5CF6', emoji: '📱' },
  ].sort((a, b) => b.pct - a.pct)
  return (
    <div className="slide-bg" style={{ background: 'linear-gradient(160deg, #0a0a1a 0%, #0D0D10 60%)' }}>
      <div className={`slide-content transition-all duration-700 ${show ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}>
        <div className="eyebrow">How the tab got settled</div>
        <div className="mt-6 text-5xl">{methods[0].emoji}</div>
        <div className="mt-4 text-white text-2xl font-bold text-center px-4">
          {methods[0].pct}% of guests paid by <span style={{ color: methods[0].color }}>{methods[0].label}</span>
        </div>
        <div className="mt-8 w-full max-w-xs space-y-4">
          {methods.map(m => (
            <div key={m.label} className="w-full">
              <div className="flex justify-between text-xs text-[#9896A4] mb-1.5">
                <span>{m.emoji} {m.label}</span>
                <span style={{ color: m.color }}>{m.pct}%</span>
              </div>
              <div className="h-2 rounded-full bg-[#1A1A1E] overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-1000 ease-out"
                  style={{ width: barReady ? `${m.pct}%` : '0%', background: m.color }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function SlideMembers({ data, active }: { data: WrapData; active: boolean }) {
  const total = useCountUp(data.totalMembers, active)
  const newOnes = useCountUp(data.newMembersThisYear, active)
  const [show, setShow] = useState(false)
  useEffect(() => { if (active) { setTimeout(() => setShow(true), 100) } else { setShow(false) } }, [active])
  return (
    <div className="slide-bg" style={{ background: 'linear-gradient(160deg, #1a001a 0%, #0D0D10 60%)' }}>
      <div className={`slide-content transition-all duration-700 ${show ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}>
        <div className="eyebrow">Our regulars</div>
        <div className="mt-6 text-5xl">🃏</div>
        <div className="mt-5 big-number" style={{ color: '#EC4899' }}>{fmt(total)}</div>
        <div className="big-label">members in<br />the family</div>
        <div className="mt-6 px-5 py-3 rounded-full text-sm font-medium flex items-center gap-2" style={{ background: 'rgba(236,72,153,0.15)', color: '#EC4899' }}>
          <span>✨</span>
          <span>{fmt(newOnes)} new members joined this year</span>
        </div>
        <p className="text-[#5A5865] text-xs mt-6 text-center">The ones who keep coming back.</p>
      </div>
    </div>
  )
}

function SlideCategory({ data, active }: { data: WrapData; active: boolean }) {
  const [show, setShow] = useState(false)
  useEffect(() => { if (active) { setTimeout(() => setShow(true), 100) } else { setShow(false) } }, [active])
  const catEmoji: Record<string, string> = {
    'House Cocktails': '🍹',
    'Classic Cocktails': '🥂',
    'Beer': '🍺',
    'Wine': '🍷',
    'Whisky': '🥃',
    'Food': '🍽️',
    'Mocktails': '🧃',
    'Others': '✨',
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
        <div className="mt-10 text-[#5A5865] text-xs text-center">
          Arkib guests know what they want.
        </div>
      </div>
    </div>
  )
}

function SlideClosing({ active }: { active: boolean }) {
  const [show, setShow] = useState(false)
  useEffect(() => { if (active) { setTimeout(() => setShow(true), 100) } else { setShow(false) } }, [active])
  return (
    <div className="slide-bg" style={{ background: 'linear-gradient(160deg, #0D0D10 0%, #1a0a2e 50%, #0D0D10 100%)' }}>
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {[...Array(30)].map((_, i) => (
          <div key={i} className="particle" style={{
            left: `${Math.random() * 100}%`,
            top: `${Math.random() * 100}%`,
            animationDelay: `${i * 0.2}s`,
            animationDuration: `${2 + Math.random() * 3}s`,
            width: `${1 + Math.random() * 3}px`,
            height: `${1 + Math.random() * 3}px`,
            opacity: 0.4 + Math.random() * 0.5,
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
    <SlideCategory key="category" data={data} active={slide === 5} />,
    <SlideHowTheyPaid key="payment" data={data} active={slide === 6} />,
    <SlideMembers key="members" data={data} active={slide === 7} />,
    <SlideClosing key="closing" active={slide === 8} />,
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
        @keyframes bounce {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-8px); }
        }
      `}</style>

      <div className="wrap-shell" onClick={handleClick}>
        {/* Progress bar */}
        <div className="progress-bar">
          {slides.map((_, i) => (
            <div key={i} className="progress-segment">
              <div className="progress-fill" style={{ width: i < slide ? '100%' : i === slide ? '60%' : '0%' }} />
            </div>
          ))}
        </div>

        {/* Slides */}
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

        {/* Dot nav */}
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
