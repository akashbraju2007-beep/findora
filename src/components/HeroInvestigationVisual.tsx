import { useState, useEffect } from 'react';
import { ScanLine, MapPin, Clock, CheckCircle2 } from 'lucide-react';

interface ShowcasePair {
  id: string;
  label: string;
  confidence: number;
  visualScore: number;
  locationScore: number;
  timelineScore: number;
  lost: {
    code: string;
    title: string;
    location: string;
    time: string;
    image: string;
  };
  found: {
    code: string;
    title: string;
    location: string;
    time: string;
    image: string;
  };
  signalSummary: string;
}

const SHOWCASE_PAIRS: ShowcasePair[] = [
  {
    id: 'headphones',
    label: 'Headphones',
    confidence: 96,
    visualScore: 98,
    locationScore: 95,
    timelineScore: 94,
    lost: {
      code: 'FND-L-482910',
      title: 'Matte Silver Headphones',
      location: 'Terminal 2, Gate B14',
      time: '14:20 · Lost',
      image: '/src/assets/images/item_headphones_silver_1796883959224.jpg',
    },
    found: {
      code: 'FND-F-482955',
      title: 'Silver ANC Headphones',
      location: 'Gate B14 Charging Bench',
      time: '15:05 · Found',
      image: '/src/assets/images/item_headphones_silver_1796883959224.jpg',
    },
    signalSummary: 'Right earcup scuff & woven charcoal headband geometry aligned (+45m delta)',
  },
  {
    id: 'wallet',
    label: 'Wallet',
    confidence: 93,
    visualScore: 95,
    locationScore: 94,
    timelineScore: 91,
    lost: {
      code: 'FND-L-391044',
      title: 'Cognac Leather Bifold',
      location: 'Union Station Cafe',
      time: '08:45 · Lost',
      image: '/src/assets/images/item_leather_wallet_1796883957935.jpg',
    },
    found: {
      code: 'FND-F-391102',
      title: 'Aged Brown Wallet',
      location: 'North Concourse Bar',
      time: '09:15 · Found',
      image: '/src/assets/images/item_leather_wallet_1796883957935.jpg',
    },
    signalSummary: 'Diagonal patina crease & saddle-stitch spacing matched (+30m delta)',
  },
  {
    id: 'backpack',
    label: 'Backpack',
    confidence: 98,
    visualScore: 99,
    locationScore: 97,
    timelineScore: 97,
    lost: {
      code: 'FND-L-274518',
      title: 'Slate Commuter Pack',
      location: 'Civic Library Level 3',
      time: '17:40 · Lost',
      image: '/src/assets/images/item_backpack_canvas_1796883962315.jpg',
    },
    found: {
      code: 'FND-F-274609',
      title: 'Charcoal Nylon Pack',
      location: '3rd Floor West Wing',
      time: '18:10 · Found',
      image: '/src/assets/images/item_backpack_canvas_1796883962315.jpg',
    },
    signalSummary: 'Brushed brass rectangular luggage tag & vertical waterproof zipper verified',
  },
];

export function HeroInvestigationVisual() {
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % SHOWCASE_PAIRS.length);
    }, 6000);
    return () => window.clearInterval(timer);
  }, []);

  const pair = SHOWCASE_PAIRS[activeIndex];

  return (
    <div
      data-testid="hero-investigation-visual"
      className="relative flex h-full min-h-[420px] flex-col justify-between overflow-hidden rounded-2xl border border-white/10 bg-[#12121C]/90 p-5 sm:p-6"
    >
      {/* Subtle ambient background grid & radial illumination */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-35"
        style={{
          backgroundImage:
            'radial-gradient(circle at 22% 20%, rgba(139, 92, 246, 0.24), transparent 52%), radial-gradient(circle at 82% 78%, rgba(6, 182, 212, 0.18), transparent 48%)',
        }}
      />

      {/* Top Interactive Case Selector */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
        <div className="flex items-center gap-2 text-xs font-medium text-[#A1A1AA]">
          <ScanLine className="h-4 w-4 text-[#8B5CF6]" aria-hidden="true" />
          <span>Active AI Correlation</span>
        </div>

        <div
          role="tablist"
          aria-label="Sample matched cases"
          className="flex max-w-full items-center gap-1 overflow-x-auto rounded-lg border border-white/[0.06] bg-[#09090F]/80 p-1"
        >
          {SHOWCASE_PAIRS.map((item, idx) => {
            const selected = idx === activeIndex;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setActiveIndex(idx)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                  selected
                    ? 'bg-[#8B5CF6] text-white'
                    : 'text-[#A1A1AA] hover:text-white'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Visual Stage: Floating Lost Card <-> Animated AI Vector Bridge <-> Found Card */}
      <div className="relative z-10 my-5 grid grid-cols-1 gap-4 sm:grid-cols-[1fr_auto_1fr] sm:items-center">
        {/* Floating Lost Card with Active AI Scan Beam */}
        <div className="animate-float-slow overflow-hidden rounded-xl border border-[#8B5CF6]/35 bg-[#0C0C14]">
          <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#09090F]">
            <img
              src={pair.lost.image}
              alt={pair.lost.title}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
            {/* Animated AI scanning beam */}
            <div
              aria-hidden="true"
              className="animate-scan-sweep pointer-events-none absolute inset-x-0 top-0 h-14 bg-gradient-to-b from-transparent via-[#8B5CF6]/35 to-[#06B6D4]/50 border-b border-[#06B6D4]"
            />
            {/* Corner reticle markers */}
            <div aria-hidden="true" className="pointer-events-none absolute inset-2.5">
              <span className="absolute top-0 left-0 h-3 w-3 border-t-2 border-l-2 border-[#8B5CF6]" />
              <span className="absolute top-0 right-0 h-3 w-3 border-t-2 border-r-2 border-[#8B5CF6]" />
              <span className="absolute bottom-0 left-0 h-3 w-3 border-b-2 border-l-2 border-[#06B6D4]" />
              <span className="absolute right-0 bottom-0 h-3 w-3 border-r-2 border-b-2 border-[#06B6D4]" />
            </div>
          </div>
          <div className="p-3.5">
            <div className="flex items-center justify-between text-[11px] font-mono text-[#A1A1AA]">
              <span className="text-[#C4B5FD]">Lost Report</span>
              <span className="tabular-nums">{pair.lost.code}</span>
            </div>
            <p className="mt-1 truncate font-display text-sm font-semibold text-white">
              {pair.lost.title}
            </p>
            <div className="mt-1.5 flex items-center gap-1.5 text-xs text-[#A1A1AA]">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-[#8B5CF6]" aria-hidden="true" />
              <span className="truncate">{pair.lost.location}</span>
            </div>
          </div>
        </div>

        {/* Center Animated Vector Bridge & Match Confidence */}
        <div className="flex flex-col items-center justify-center py-1 sm:w-28">
          <svg
            aria-hidden="true"
            viewBox="0 0 112 64"
            className="hidden h-14 w-28 sm:block"
            fill="none"
          >
            <path
              d="M4 32 C 34 8, 78 8, 108 32"
              stroke="url(#gradPurpleCyan)"
              strokeWidth="1.75"
              strokeDasharray="6 6"
              className="animate-dash-flow"
            />
            <path
              d="M4 32 C 34 56, 78 56, 108 32"
              stroke="url(#gradCyanPurple)"
              strokeWidth="1.5"
              strokeDasharray="4 6"
              className="animate-dash-flow"
              opacity="0.7"
            />
            <circle cx="4" cy="32" r="3.5" fill="#8B5CF6" />
            <circle cx="108" cy="32" r="3.5" fill="#06B6D4" />
            <defs>
              <linearGradient id="gradPurpleCyan" x1="0" y1="0" x2="112" y2="0">
                <stop offset="0%" stopColor="#8B5CF6" />
                <stop offset="100%" stopColor="#06B6D4" />
              </linearGradient>
              <linearGradient id="gradCyanPurple" x1="0" y1="0" x2="112" y2="0">
                <stop offset="0%" stopColor="#06B6D4" />
                <stop offset="100%" stopColor="#8B5CF6" />
              </linearGradient>
            </defs>
          </svg>

          <div className="flex flex-col items-center rounded-xl border border-[#22C55E]/35 bg-[#09090F]/95 px-3.5 py-2 text-center">
            <span className="font-mono text-xl font-semibold text-white tabular-nums">
              {pair.confidence}%
            </span>
            <span className="mt-0.5 flex items-center gap-1 text-[11px] font-medium text-[#22C55E]">
              <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
              AI Match
            </span>
          </div>
        </div>

        {/* Floating Found Card */}
        <div className="animate-float-delayed overflow-hidden rounded-xl border border-[#06B6D4]/35 bg-[#0C0C14]">
          <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#09090F]">
            <img
              src={pair.found.image}
              alt={pair.found.title}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#09090F]/70 via-transparent to-transparent"
            />
          </div>
          <div className="p-3.5">
            <div className="flex items-center justify-between text-[11px] font-mono text-[#A1A1AA]">
              <span className="text-[#67E8F9]">Found Report</span>
              <span className="tabular-nums">{pair.found.code}</span>
            </div>
            <p className="mt-1 truncate font-display text-sm font-semibold text-white">
              {pair.found.title}
            </p>
            <div className="mt-1.5 flex items-center gap-1.5 text-xs text-[#A1A1AA]">
              <Clock className="h-3.5 w-3.5 shrink-0 text-[#06B6D4]" aria-hidden="true" />
              <span className="truncate">{pair.found.location}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Match Vector Breakdown */}
      <div className="relative z-10 border-t border-white/[0.08] pt-4">
        <p className="text-xs leading-relaxed text-[#D4D4D8]">{pair.signalSummary}</p>
        <div className="mt-3 grid grid-cols-3 gap-4 text-xs">
          <div>
            <div className="flex items-center justify-between text-[#A1A1AA]">
              <span>Visual</span>
              <span className="font-mono text-white tabular-nums">{pair.visualScore}%</span>
            </div>
            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-[#8B5CF6] transition-all duration-300"
                style={{ width: `${pair.visualScore}%` }}
              />
            </div>
          </div>
          <div>
            <div className="flex items-center justify-between text-[#A1A1AA]">
              <span>Location</span>
              <span className="font-mono text-white tabular-nums">{pair.locationScore}%</span>
            </div>
            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-[#06B6D4] transition-all duration-300"
                style={{ width: `${pair.locationScore}%` }}
              />
            </div>
          </div>
          <div>
            <div className="flex items-center justify-between text-[#A1A1AA]">
              <span>Timeline</span>
              <span className="font-mono text-white tabular-nums">{pair.timelineScore}%</span>
            </div>
            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-[#22C55E] transition-all duration-300"
                style={{ width: `${pair.timelineScore}%` }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
