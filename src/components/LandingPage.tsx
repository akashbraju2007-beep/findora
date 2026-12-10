import { ArrowRight, CheckCircle2, Search, ShieldCheck, X } from 'lucide-react';
import { motion } from 'motion/react';
import type { AppView, ItemMatch, ItemReport, PlatformStats, UserProfile } from '../lib/types';
import { HeroInvestigationVisual } from './HeroInvestigationVisual';

interface LandingPageProps {
  user: UserProfile | null;
  showWelcomePopup: boolean;
  onDismissWelcome: () => void;
  stats: PlatformStats | null;
  matches: ItemMatch[];
  onNavigate: (view: AppView) => void;
  onInspectItem: (item: ItemReport) => void;
}

export function LandingPage({
  user,
  showWelcomePopup,
  onDismissWelcome,
  stats,
  matches,
  onNavigate,
  onInspectItem,
}: LandingPageProps) {
  const displayStats = stats ?? {
    itemsReported: 1428,
    successfulMatches: 1184,
    itemsRecovered: 1092,
    activeInvestigations: 146,
  };

  return (
    <div className="pb-20">
      {/* Hero Section: Balanced 2-column split */}
      <section className="relative overflow-hidden border-b border-white/[0.08]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-40 left-1/2 h-[420px] w-[780px] -translate-x-1/2 rounded-full bg-[#8B5CF6]/12 blur-[120px]"
        />

        <div className="mx-auto max-w-[1280px] px-5 pt-8 pb-14 sm:px-8 lg:pt-12 lg:pb-16">
          {/* Top-of-Home Registered User Name Popup */}
          {user && showWelcomePopup && (
            <motion.div
              initial={{ opacity: 0, y: -14, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.28, ease: 'easeOut' }}
              data-testid="home-user-popup"
              className="mb-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#22C55E]/35 bg-[#12121C]/95 px-5 py-3.5 shadow-[0_0_32px_rgba(34,197,94,0.12)]"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#22C55E]/15 font-display text-sm font-bold text-[#4ADE80]">
                  {user.fullName.charAt(0).toUpperCase()}
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-[#22C55E]" aria-hidden="true" />
                    <p className="truncate font-display text-sm font-semibold text-white sm:text-base">
                      Welcome, {user.fullName}!
                    </p>
                  </div>
                  <p className="truncate text-xs text-[#A1A1AA]">
                    {user.email}
                    {user.phone ? ` · ${user.phone}` : ''}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onNavigate('dashboard')}
                  className="inline-flex h-8 items-center rounded-lg border border-white/12 bg-[#09090F] px-3 text-xs font-medium text-white transition-colors hover:border-[#8B5CF6]/60"
                >
                  My Dashboard
                </button>
                <button
                  type="button"
                  onClick={onDismissWelcome}
                  aria-label="Dismiss welcome banner"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#A1A1AA] hover:bg-white/5 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </motion.div>
          )}

          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-stretch lg:gap-10">
            {/* Left Proposition Column */}
            <div className="flex flex-col justify-center lg:col-span-5">
              <p className="text-sm font-medium text-[#A78BFA]">
                AI Lost &amp; Found Investigation Platform
              </p>

              <h1
                className="mt-4 font-display font-bold tracking-tight text-white [text-wrap:balance]"
                style={{ fontSize: 'clamp(2.35rem, 4.2vw, 3.65rem)', lineHeight: 1.08 }}
              >
                Lost Something? Let AI Find It.
              </h1>

              <p className="mt-5 max-w-[54ch] text-base leading-relaxed text-[#A1A1AA]">
                Your personal AI detective that connects lost belongings with their rightful
                owners through intelligent image recognition and smart matching.
              </p>

              {/* Two Prominent CTA Buttons */}
              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <button
                  type="button"
                  onClick={() => onNavigate('report-lost')}
                  className="inline-flex h-12 items-center gap-2 rounded-xl bg-[#8B5CF6] px-6 text-sm font-semibold text-white whitespace-nowrap transition-all duration-150 hover:bg-[#7C3AED] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6] focus-visible:ring-offset-2 focus-visible:ring-offset-[#09090F]"
                >
                  <span>Report Lost Item</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('report-found')}
                  className="inline-flex h-12 items-center gap-2 rounded-xl border border-white/15 bg-[#12121C] px-6 text-sm font-semibold text-white whitespace-nowrap transition-colors duration-150 hover:border-[#06B6D4]/60 hover:bg-[#181826] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#06B6D4]"
                >
                  <span>I Found Something</span>
                </button>
              </div>

              <div className="mt-8 grid grid-cols-1 gap-2 border-t border-white/[0.08] pt-6 text-xs text-[#A1A1AA] sm:grid-cols-3 sm:gap-4">
                <span>Visual &amp; text matching</span>
                <span>Location &amp; time correlation</span>
                <span>Private claim verification</span>
              </div>
            </div>

            {/* Right Animated Investigation Canvas */}
            <div className="lg:col-span-7">
              <HeroInvestigationVisual />
            </div>
          </div>

          {/* Full-width 4-column Statistics Strip below Hero Split */}
          <div
            data-testid="platform-stats-strip"
            className="mt-12 grid grid-cols-2 divide-y divide-white/[0.08] rounded-2xl border border-white/[0.08] bg-[#12121C]/70 sm:grid-cols-4 sm:divide-x sm:divide-y-0"
          >
            <div className="px-6 py-5">
              <p className="text-xs font-medium text-[#A1A1AA]">Items Reported</p>
              <p className="mt-1.5 font-mono text-2xl font-semibold text-white tabular-nums sm:text-3xl">
                {displayStats.itemsReported.toLocaleString()}
              </p>
              <p className="mt-1 text-xs text-[#71717A]">Logged across all zones</p>
            </div>

            <div className="px-6 py-5">
              <p className="text-xs font-medium text-[#A1A1AA]">Successful Matches</p>
              <p className="mt-1.5 font-mono text-2xl font-semibold text-[#A78BFA] tabular-nums sm:text-3xl">
                {displayStats.successfulMatches.toLocaleString()}
              </p>
              <p className="mt-1 text-xs text-[#71717A]">AI confidence verified</p>
            </div>

            <div className="px-6 py-5">
              <p className="text-xs font-medium text-[#A1A1AA]">Items Recovered</p>
              <p className="mt-1.5 font-mono text-2xl font-semibold text-[#22C55E] tabular-nums sm:text-3xl">
                {displayStats.itemsRecovered.toLocaleString()}
              </p>
              <p className="mt-1 text-xs text-[#71717A]">Returned to owners</p>
            </div>

            <div className="px-6 py-5">
              <p className="text-xs font-medium text-[#A1A1AA]">Active Investigations</p>
              <p className="mt-1.5 font-mono text-2xl font-semibold text-[#22D3EE] tabular-nums sm:text-3xl">
                {displayStats.activeInvestigations.toLocaleString()}
              </p>
              <p className="mt-1 text-xs text-[#71717A]">Monitoring new reports</p>
            </div>
          </div>
        </div>
      </section>

      {/* Live AI Matches Showcase (Proof adjacent to Claim) */}
      <section className="mx-auto max-w-[1280px] px-5 pt-16 sm:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Recent AI Case Matches
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-[#A1A1AA]">
              Real-time pairings scored by multimodal visual analysis, spatial proximity, and
              distinguishing characteristics.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('discover')}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#A78BFA] transition-colors hover:text-white"
          >
            <span>Browse all reports</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-3">
          {matches.slice(0, 3).map((match) => {
            const lost = match.lostItem;
            const found = match.foundItem;
            if (!lost || !found) return null;
            return (
              <article
                key={match.id}
                className="flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#12121C] p-5 transition-colors hover:border-[#8B5CF6]/45"
              >
                <div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#A1A1AA]">
                      {lost.category} <span aria-hidden="true">·</span>{' '}
                      <span
                        className={
                          match.status === 'recovered'
                            ? 'text-[#22C55E]'
                            : match.status === 'verified'
                              ? 'text-[#06B6D4]'
                              : 'text-[#C4B5FD]'
                        }
                      >
                        {match.status === 'recovered'
                          ? 'Recovered'
                          : match.status === 'verified'
                            ? 'Match Verified'
                            : 'Under Review'}
                      </span>
                    </span>
                    <span className="font-mono text-sm font-semibold text-white tabular-nums">
                      {match.confidenceScore}% match
                    </span>
                  </div>

                  {/* Visual comparison thumbnails */}
                  <div className="mt-4 grid grid-cols-2 gap-3">
                    <div className="overflow-hidden rounded-lg border border-white/[0.08] bg-[#09090F]">
                      <div className="aspect-[4/3] w-full overflow-hidden">
                        {lost.imageUrl ? (
                          <img
                            src={lost.imageUrl}
                            alt={lost.itemName}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-xs text-[#71717A]">
                            No photo
                          </div>
                        )}
                      </div>
                      <p className="truncate px-2.5 py-2 text-[11px] text-[#A1A1AA]">
                        Lost · {lost.location}
                      </p>
                    </div>

                    <div className="overflow-hidden rounded-lg border border-white/[0.08] bg-[#09090F]">
                      <div className="aspect-[4/3] w-full overflow-hidden">
                        {found.imageUrl ? (
                          <img
                            src={found.imageUrl}
                            alt={found.itemName}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-xs text-[#71717A]">
                            No photo
                          </div>
                        )}
                      </div>
                      <p className="truncate px-2.5 py-2 text-[11px] text-[#A1A1AA]">
                        Found · {found.location}
                      </p>
                    </div>
                  </div>

                  <h3 className="mt-4 font-display text-base font-semibold text-white">
                    {lost.itemName}
                  </h3>
                  <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-[#A1A1AA]">
                    {match.aiReasoning}
                  </p>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-white/[0.06] pt-4">
                  <span className="font-mono text-xs text-[#71717A] tabular-nums">
                    {lost.reportCode}
                  </span>
                  <button
                    type="button"
                    onClick={() => onInspectItem(lost)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#A78BFA] hover:text-white"
                  >
                    <span>Inspect dossier</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* How It Works Asymmetric Editorial Section */}
      <section className="mx-auto max-w-[1280px] px-5 pt-20 sm:px-8">
        <div className="max-w-2xl">
          <h2 className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
            How FINDORA Resolves Cases
          </h2>
          <p className="mt-2 text-sm text-[#A1A1AA]">
            Every report triggers a structured visual and spatial investigation instead of forcing
            you to scroll through hundreds of unindexed listings.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="rounded-2xl border border-white/[0.08] bg-[#12121C] p-7 lg:col-span-5">
            <p className="font-mono text-xs text-[#A78BFA]">01. Visual &amp; Detail Intake</p>
            <h3 className="mt-3 font-display text-xl font-semibold text-white">
              Capture every distinguishing clue in under a minute
            </h3>
            <p className="mt-3 text-sm leading-relaxed text-[#A1A1AA]">
              Upload a photo, mark the last seen or found location, note scratches or engravings,
              and generate an indexed report ID immediately stored in your case ledger.
            </p>
            <div className="mt-6 flex items-center gap-2 text-xs text-[#D4D4D8]">
              <Search className="h-4 w-4 text-[#8B5CF6]" aria-hidden="true" />
              <span>Supports 9 structured belonging categories</span>
            </div>
          </div>

          <div className="rounded-2xl border border-white/[0.08] bg-[#12121C] p-7 lg:col-span-7">
            <p className="font-mono text-xs text-[#22D3EE]">02. Multimodal AI Investigation</p>
            <h3 className="mt-3 font-display text-xl font-semibold text-white">
              FINDORA AI cross-examines images, timelines, and locations
            </h3>
            <p className="mt-3 text-sm leading-relaxed text-[#A1A1AA]">
              As soon as a report is filed, our multimodal AI investigation engine compares visual
              geometry, colors, hardware marks, geographic proximity, and time windows against
              opposite-type reports to calculate calibrated match confidence scores.
            </p>
            <div className="mt-6 grid grid-cols-1 gap-4 border-t border-white/[0.08] pt-5 sm:grid-cols-2">
              <div className="flex items-start gap-2.5 text-xs text-[#D4D4D8]">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#22C55E]" aria-hidden="true" />
                <span>Side-by-side reasoning explains why two items match</span>
              </div>
              <div className="flex items-start gap-2.5 text-xs text-[#D4D4D8]">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#06B6D4]" aria-hidden="true" />
                <span>Verified owner handoff &amp; instant dashboard notifications</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Quiet Footer */}
      <footer className="mx-auto mt-20 max-w-[1280px] border-t border-white/[0.08] px-5 pt-10 sm:px-8">
        <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
          <div>
            <p className="font-display text-base font-bold tracking-tight text-white">FINDORA</p>
            <p className="mt-1 text-xs text-[#71717A]">
              The AI Lost &amp; Found Detective · Intelligent visual recovery platform.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-xs text-[#A1A1AA]">
            <button type="button" onClick={() => onNavigate('report-lost')} className="hover:text-white">
              Report Lost
            </button>
            <button type="button" onClick={() => onNavigate('report-found')} className="hover:text-white">
              Report Found
            </button>
            <button type="button" onClick={() => onNavigate('discover')} className="hover:text-white">
              Discover Items
            </button>
            <button type="button" onClick={() => onNavigate('how-it-works')} className="hover:text-white">
              How It Works
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
