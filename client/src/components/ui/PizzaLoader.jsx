import { useEffect, useState } from 'react';

const SLICES = [0, 60, 120, 180, 240, 300];

export function PizzaSpinner({ size = 112 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      className="drop-shadow-[0_14px_28px_rgba(216,56,30,0.28)]"
      aria-hidden="true"
    >
      {/* Outer stone peel */}
      <circle cx="60" cy="60" r="56" fill="#1A1917" stroke="#3D3B38" strokeWidth="1.5" />

      {/* 6 Animated Pizza Slices */}
      {SLICES.map((deg, idx) => (
        <g
          key={deg}
          transform={`rotate(${deg} 60 60)`}
          className="origin-center animate-pulse"
          style={{ animationDelay: `${idx * 160}ms`, animationDuration: '1.2s' }}
        >
          {/* Crust arc */}
          <path
            d="M60 60 L60 12 A48 48 0 0 1 101.57 36 Z"
            fill="#D9944A"
            stroke="#0F0E0D"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          {/* San Marzano sauce + mozzarella */}
          <path
            d="M60 60 L60 19 A41 41 0 0 1 95.5 39.5 Z"
            fill="#D8381E"
          />
          <path
            d="M60 60 L60 23 A37 37 0 0 1 92 41.5 Z"
            fill="#FFF6DF"
            opacity="0.88"
          />
          {/* Pepperoni + basil accent */}
          <circle cx="71" cy="34" r="4" fill="#9E2114" />
          <circle cx="80" cy="44" r="3.4" fill="#9E2114" />
          <circle cx="67" cy="46" r="2.1" fill="#3F7D4E" />
        </g>
      ))}
    </svg>
  );
}

export default function PizzaLoader({ label = 'Firing up the hearth...', fullPage = false }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex flex-col items-center justify-center text-center bg-charcoal-950 text-cream-100 px-6 ${
        fullPage ? 'min-h-[70vh] border border-charcoal-800' : 'py-16 border border-charcoal-800'
      }`}
    >
      <PizzaSpinner size={108} />
      <p className="mt-6 font-hand text-2xl text-mustard-300">900°F oak-fired deck</p>
      <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight text-cream-100">
        {label}
      </h2>
      <div className="mt-5 h-1 w-44 overflow-hidden bg-charcoal-800">
        <div className="h-full w-1/2 bg-tomato-600 animate-[marquee-scroll_1.2s_ease-in-out_infinite]" />
      </div>
    </div>
  );
}

export function PizzaPreloader() {
  const [phase, setPhase] = useState(() => {
    if (typeof window === 'undefined') return 'done';
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return 'done';
    if (sessionStorage.getItem('sr_preloaded') === '1') return 'done';
    return 'visible';
  });

  useEffect(() => {
    if (phase !== 'visible') return undefined;
    const fadeTimer = setTimeout(() => setPhase('fading'), 950);
    const doneTimer = setTimeout(() => {
      sessionStorage.setItem('sr_preloaded', '1');
      setPhase('done');
    }, 1400);

    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(doneTimer);
    };
  }, [phase]);

  if (phase === 'done') return null;

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-charcoal-950 text-cream-100 transition-all duration-500 ${
        phase === 'fading' ? 'opacity-0 -translate-y-4 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div
        className="pointer-events-none absolute h-80 w-80 rounded-full bg-tomato-600/20 blur-[110px]"
      />
      <div className="relative flex flex-col items-center text-center px-6">
        <PizzaSpinner size={120} />
        <p className="mt-6 font-hand text-2xl text-mustard-300">stretching 48h dough...</p>
        <p className="mt-1 font-display text-4xl sm:text-5xl font-bold tracking-tight">
          Slice<span className="italic font-normal text-tomato-500">Rush</span>
        </p>
        <p className="mt-2 text-[11px] uppercase tracking-[0.26em] text-cream-200/55">
          Wood-Fired Artisan Kitchen
        </p>
      </div>
    </div>
  );
}
