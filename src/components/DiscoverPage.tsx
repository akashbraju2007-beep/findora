import { useState, useMemo } from 'react';
import { ArrowRight, MapPin, Search, Clock, Package } from 'lucide-react';
import { filterItems, formatRelativeDate } from '../lib/matching';
import {
  ITEM_CATEGORIES,
  type AppView,
  type ItemCategory,
  type ItemReport,
  type ItemReportType,
} from '../lib/types';

interface DiscoverPageProps {
  items: ItemReport[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  onInspectItem: (item: ItemReport) => void;
  onNavigate: (view: AppView) => void;
}

export function DiscoverPage({
  items,
  loading,
  error,
  onRetry,
  onInspectItem,
  onNavigate,
}: DiscoverPageProps) {
  const [typeFilter, setTypeFilter] = useState<'all' | ItemReportType>('all');
  const [categoryFilter, setCategoryFilter] = useState<'All' | ItemCategory>('All');
  const [query, setQuery] = useState('');

  const filtered = useMemo(
    () =>
      filterItems(items, {
        type: typeFilter,
        category: categoryFilter,
        query,
      }),
    [items, typeFilter, categoryFilter, query],
  );

  return (
    <section className="mx-auto max-w-[1280px] px-5 py-10 sm:px-8 sm:py-12">
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-white">
            Discover Reported Items
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#A1A1AA]">
            Search active lost and found cases across every category, inspect AI match evidence, or
            trigger a fresh multimodal comparison.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate('report-lost')}
            className="inline-flex h-10 items-center rounded-lg bg-[#8B5CF6] px-4 text-xs font-semibold text-white whitespace-nowrap hover:bg-[#7C3AED]"
          >
            Report Lost
          </button>
          <button
            type="button"
            onClick={() => onNavigate('report-found')}
            className="inline-flex h-10 items-center rounded-lg border border-white/15 bg-[#12121C] px-4 text-xs font-semibold text-white whitespace-nowrap hover:border-[#06B6D4]/60"
          >
            Report Found
          </button>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="mt-8 space-y-4 rounded-2xl border border-white/[0.08] bg-[#12121C] p-5">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#71717A]"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Search reported items"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by item name, location, distinguishing marks, or report ID..."
              className="h-11 w-full rounded-xl border border-white/12 bg-[#09090F] pr-4 pl-10 text-sm text-white placeholder-[#71717A] focus:border-[#8B5CF6] focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]/30"
            />
          </div>

          <div
            role="group"
            aria-label="Filter by report type"
            className="inline-flex shrink-0 items-center rounded-xl border border-white/[0.08] bg-[#09090F] p-1"
          >
            {(
              [
                { value: 'all', label: 'All Reports' },
                { value: 'lost', label: 'Lost Items' },
                { value: 'found', label: 'Found Items' },
              ] as const
            ).map((tab) => {
              const active = typeFilter === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  onClick={() => setTypeFilter(tab.value)}
                  className={`h-9 rounded-lg px-3.5 text-xs font-medium whitespace-nowrap transition-colors ${
                    active ? 'bg-[#8B5CF6] text-white' : 'text-[#A1A1AA] hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Category Segmented Bar */}
        <div className="flex flex-wrap items-center gap-1.5 border-t border-white/[0.06] pt-4">
          {(['All', ...ITEM_CATEGORIES] as const).map((cat) => {
            const active = categoryFilter === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`h-8 rounded-lg px-3 text-xs font-medium whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-white text-[#09090F]'
                    : 'text-[#A1A1AA] hover:bg-white/[0.06] hover:text-white'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Results Count */}
      <div className="mt-6 flex items-center justify-between text-xs text-[#A1A1AA]">
        <span data-testid="discover-results-count" className="tabular-nums">
          Showing {filtered.length} {filtered.length === 1 ? 'report' : 'reports'}
        </span>
        {(query || typeFilter !== 'all' || categoryFilter !== 'All') && (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setTypeFilter('all');
              setCategoryFilter('All');
            }}
            className="text-[#A78BFA] hover:text-white"
          >
            Reset filters
          </button>
        )}
      </div>

      {/* Loading / Error / Empty / Populated States */}
      {loading ? (
        <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div
              key={n}
              className="h-[360px] animate-pulse rounded-2xl border border-white/[0.06] bg-[#12121C]"
            />
          ))}
        </div>
      ) : error ? (
        <div className="mt-8 rounded-2xl border border-red-500/30 bg-red-500/10 p-8 text-center">
          <p className="text-sm font-medium text-red-200">{error}</p>
          <button
            type="button"
            onClick={onRetry}
            className="mt-4 inline-flex h-10 items-center rounded-lg bg-white/10 px-4 text-xs font-medium text-white hover:bg-white/15"
          >
            Retry Loading
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-white/[0.08] bg-[#12121C] p-12 text-center">
          <Package className="mx-auto h-8 w-8 text-[#71717A]" aria-hidden="true" />
          <h2 className="mt-4 font-display text-lg font-semibold text-white">
            No matching items found
          </h2>
          <p className="mt-1.5 text-sm text-[#A1A1AA]">
            Try broadening your search terms or file a new report so FINDORA watches for future
            matches.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('report-lost')}
            className="mt-5 inline-flex h-10 items-center rounded-lg bg-[#8B5CF6] px-5 text-xs font-semibold text-white hover:bg-[#7C3AED]"
          >
            Report Lost Item
          </button>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => (
            <article
              key={item.id}
              className="group flex flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-[#12121C] transition-colors hover:border-[#8B5CF6]/50"
            >
              <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#09090F]">
                {item.imageUrl ? (
                  <img
                    src={item.imageUrl}
                    alt={item.itemName}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#12121C] to-[#09090F] px-6 text-center">
                    <Package className="h-8 w-8 text-[#71717A]" aria-hidden="true" />
                    <span className="mt-2 text-xs text-[#71717A]">{item.category}</span>
                  </div>
                )}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#09090F]/85 to-transparent"
                />
                <span className="absolute bottom-3 left-3.5 font-mono text-[11px] font-medium text-white/90 tabular-nums">
                  {item.reportCode}
                </span>
              </div>

              <div className="flex flex-1 flex-col justify-between p-5">
                <div>
                  {/* Quiet Unboxed Inline Metadata (Zero-Pill Discipline) */}
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                    <span
                      className={`font-semibold ${
                        item.type === 'lost' ? 'text-[#C4B5FD]' : 'text-[#22D3EE]'
                      }`}
                    >
                      {item.type === 'lost' ? 'Lost' : 'Found'}
                    </span>
                    <span aria-hidden="true" className="text-[#52525B]">
                      ·
                    </span>
                    <span className="text-[#A1A1AA]">{item.category}</span>
                    <span aria-hidden="true" className="text-[#52525B]">
                      ·
                    </span>
                    <span
                      className={
                        item.investigationStatus === 'recovered'
                          ? 'text-[#22C55E]'
                          : item.investigationStatus === 'matched'
                            ? 'text-[#A78BFA]'
                            : 'text-[#A1A1AA]'
                      }
                    >
                      {item.investigationStatus === 'recovered'
                        ? 'Recovered'
                        : item.investigationStatus === 'matched'
                          ? 'AI Matched'
                          : 'Investigating'}
                    </span>
                  </div>

                  <h2 className="mt-2 font-display text-base font-semibold text-white">
                    {item.itemName}
                  </h2>

                  <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[#A1A1AA]">
                    {item.description}
                  </p>

                  <div className="mt-4 space-y-1.5 text-xs text-[#A1A1AA]">
                    <div className="flex items-center gap-2">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-[#8B5CF6]" aria-hidden="true" />
                      <span className="truncate">{item.location}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Clock className="h-3.5 w-3.5 shrink-0 text-[#06B6D4]" aria-hidden="true" />
                      <span className="tabular-nums">{formatRelativeDate(item.eventDate)}</span>
                    </div>
                  </div>
                </div>

                <div className="mt-5 border-t border-white/[0.06] pt-4">
                  <button
                    type="button"
                    onClick={() => onInspectItem(item)}
                    className="inline-flex w-full items-center justify-between text-xs font-semibold text-white transition-colors hover:text-[#A78BFA]"
                  >
                    <span>Inspect Case &amp; AI Matches</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
