import { ArrowRight, CheckCircle2, FileSearch, MapPin, ScanLine, ShieldCheck } from 'lucide-react';
import type { AppView } from '../lib/types';

interface HowItWorksPageProps {
  onNavigate: (view: AppView) => void;
}

const STEPS = [
  {
    index: '01',
    title: 'Log Visual & Descriptive Clues',
    description:
      'File a lost or found report in three guided steps. Upload a photograph, choose from 9 structured belonging categories, and record unique traits like scuffs, tags, or engravings.',
    icon: FileSearch,
    accent: '#8B5CF6',
  },
  {
    index: '02',
    title: 'Spatial & Timeline Indexing',
    description:
      'Every report receives a unique case code and is cross-indexed by location tokens and event timestamps so nearby reports within realistic recovery windows surface first.',
    icon: MapPin,
    accent: '#06B6D4',
  },
  {
    index: '03',
    title: 'Multimodal AI Matching Engine',
    description:
      'FINDORA examines both uploaded photographs and structured evidence side-by-side to score visual similarity, spatial proximity, and description alignment.',
    icon: ScanLine,
    accent: '#8B5CF6',
  },
  {
    index: '04',
    title: 'Verified Claim & Safe Recovery',
    description:
      'When a strong match is detected, both parties receive dashboard alerts with reasoning breakdowns so ownership can be confirmed before handoff.',
    icon: ShieldCheck,
    accent: '#22C55E',
  },
];

export function HowItWorksPage({ onNavigate }: HowItWorksPageProps) {
  return (
    <section className="mx-auto max-w-[1160px] px-5 py-12 sm:px-8 sm:py-16">
      <div className="max-w-2xl">
        <p className="text-sm font-medium text-[#A78BFA]">Investigation Architecture</p>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl [text-wrap:balance]">
          How FINDORA Connects Lost Items with Their Owners
        </h1>
        <p className="mt-3 text-base leading-relaxed text-[#A1A1AA]">
          Instead of manual bulletin boards, FINDORA treats every lost or found item as a structured
          case file analyzed by multimodal AI vision and metadata reasoning.
        </p>
      </div>

      <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2">
        {STEPS.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.index}
              className="rounded-2xl border border-white/[0.08] bg-[#12121C] p-7"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-sm font-semibold text-[#A1A1AA] tabular-nums">
                  {item.index}.
                </span>
                <Icon className="h-5 w-5" style={{ color: item.accent }} aria-hidden="true" />
              </div>
              <h2 className="mt-4 font-display text-xl font-semibold text-white">{item.title}</h2>
              <p className="mt-2.5 text-sm leading-relaxed text-[#A1A1AA]">{item.description}</p>
            </div>
          );
        })}
      </div>

      {/* Bottom Action Banner */}
      <div className="mt-12 flex flex-col items-start justify-between gap-6 rounded-2xl border border-white/10 bg-gradient-to-r from-[#12121C] via-[#151326] to-[#12121C] p-8 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium text-[#22C55E]">
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            <span>Ready to start a case</span>
          </div>
          <h2 className="mt-2 font-display text-2xl font-bold text-white">
            Launch an AI investigation in 60 seconds
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('report-lost')}
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#8B5CF6] px-5 text-sm font-semibold text-white whitespace-nowrap hover:bg-[#7C3AED]"
          >
            <span>Report Lost Item</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => onNavigate('report-found')}
            className="inline-flex h-11 items-center rounded-xl border border-white/15 bg-[#09090F] px-5 text-sm font-semibold text-white whitespace-nowrap hover:border-[#06B6D4]/60"
          >
            I Found Something
          </button>
        </div>
      </div>
    </section>
  );
}
