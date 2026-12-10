import { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Loader2,
  MapPin,
  RefreshCw,
  ScanLine,
  User,
  X,
} from 'lucide-react';
import { api } from '../lib/api';
import { formatRelativeDate } from '../lib/matching';
import type { ItemMatch, ItemReport, MatchStatus, UserProfile } from '../lib/types';

interface ItemDetailModalProps {
  item: ItemReport | null;
  user: UserProfile | null;
  onClose: () => void;
  onOpenAuth: () => void;
  onMatchUpdated: () => void;
}

export function ItemDetailModal({
  item,
  user,
  onClose,
  onOpenAuth,
  onMatchUpdated,
}: ItemDetailModalProps) {
  const [matches, setMatches] = useState<ItemMatch[]>([]);
  const [loading, setLoading] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [updatingMatchId, setUpdatingMatchId] = useState<number | null>(null);

  useEffect(() => {
    if (!item) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    api
      .getItemDetail(item.id)
      .then((res) => {
        if (!cancelled) setMatches(res.matches);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Unable to load case details.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [item]);

  if (!item) return null;

  const handleTriggerScan = async () => {
    setScanning(true);
    setError(null);
    try {
      const res = await api.triggerAiScan(item.id);
      if (res.matches.length > 0) {
        const refreshed = await api.getItemDetail(item.id);
        setMatches(refreshed.matches);
        onMatchUpdated();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'AI scan failed.');
    } finally {
      setScanning(false);
    }
  };

  const handleUpdateMatchStatus = async (matchId: number, status: MatchStatus) => {
    if (!user) {
      onOpenAuth();
      return;
    }
    setUpdatingMatchId(matchId);
    setError(null);
    try {
      const res = await api.updateMatchStatus(matchId, status);
      setMatches((prev) => prev.map((m) => (m.id === matchId ? res.match : m)));
      onMatchUpdated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update match status.');
    } finally {
      setUpdatingMatchId(null);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="case-dossier-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
    >
      <div className="relative flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-white/12 bg-[#12121C]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/[0.08] px-6 py-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs text-[#A1A1AA]">
              <span className={item.type === 'lost' ? 'text-[#C4B5FD]' : 'text-[#22D3EE]'}>
                {item.type === 'lost' ? 'Lost Item Dossier' : 'Found Item Dossier'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{item.reportCode}</span>
            </div>
            <h2
              id="case-dossier-title"
              className="mt-0.5 truncate font-display text-lg font-bold text-white"
            >
              {item.itemName}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close case dossier"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 text-[#A1A1AA] hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="overflow-y-auto p-6">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
            {/* Evidence Image */}
            <div className="md:col-span-5">
              <div className="overflow-hidden rounded-xl border border-white/10 bg-[#09090F]">
                {item.imageUrl ? (
                  <img
                    src={item.imageUrl}
                    alt={item.itemName}
                    referrerPolicy="no-referrer"
                    className="aspect-[4/3] w-full object-cover"
                  />
                ) : (
                  <div className="flex aspect-[4/3] items-center justify-center text-xs text-[#71717A]">
                    No visual evidence attached
                  </div>
                )}
              </div>

              <div className="mt-4 space-y-2.5 rounded-xl border border-white/[0.08] bg-[#09090F] p-4 text-xs">
                <div className="flex items-center gap-2 text-[#D4D4D8]">
                  <MapPin className="h-4 w-4 shrink-0 text-[#8B5CF6]" aria-hidden="true" />
                  <span>{item.location}</span>
                </div>
                <div className="flex items-center gap-2 text-[#D4D4D8]">
                  <Clock className="h-4 w-4 shrink-0 text-[#06B6D4]" aria-hidden="true" />
                  <span className="tabular-nums">{formatRelativeDate(item.eventDate)}</span>
                </div>
                <div className="flex items-center gap-2 text-[#A1A1AA]">
                  <User className="h-4 w-4 shrink-0 text-[#71717A]" aria-hidden="true" />
                  <span>Reported by {item.reporterName}</span>
                </div>
              </div>
            </div>

            {/* Metadata Details */}
            <div className="space-y-4 md:col-span-7">
              <div>
                <p className="text-xs font-medium text-[#A1A1AA]">Description</p>
                <p className="mt-1.5 text-sm leading-relaxed text-[#E4E4E7]">{item.description}</p>
              </div>

              {item.distinguishingFeatures && (
                <div className="border-t border-white/[0.06] pt-4">
                  <p className="text-xs font-medium text-[#A1A1AA]">Distinguishing Characteristics</p>
                  <p className="mt-1 text-sm text-white">{item.distinguishingFeatures}</p>
                </div>
              )}

              {item.conditionOrStatus && (
                <div className="border-t border-white/[0.06] pt-4">
                  <p className="text-xs font-medium text-[#A1A1AA]">Condition &amp; Custody</p>
                  <p className="mt-1 text-sm text-white">{item.conditionOrStatus}</p>
                </div>
              )}

              {item.additionalInfo && (
                <div className="border-t border-white/[0.06] pt-4">
                  <p className="text-xs font-medium text-[#A1A1AA]">Additional Notes</p>
                  <p className="mt-1 text-sm text-[#D4D4D8]">{item.additionalInfo}</p>
                </div>
              )}
            </div>
          </div>

          {/* AI Investigation Matches Section */}
          <div className="mt-8 border-t border-white/[0.08] pt-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <ScanLine className="h-4 w-4 text-[#8B5CF6]" aria-hidden="true" />
                <h3 className="font-display text-base font-semibold text-white">
                  AI Match Investigation Results
                </h3>
              </div>

              <button
                type="button"
                onClick={handleTriggerScan}
                disabled={scanning}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/15 bg-[#09090F] px-3.5 text-xs font-medium text-white hover:border-[#8B5CF6]/60 disabled:opacity-60"
              >
                {scanning ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#8B5CF6]" />
                ) : (
                  <RefreshCw className="h-3.5 w-3.5 text-[#8B5CF6]" />
                )}
                <span>{scanning ? 'Running AI Scan...' : 'Run Fresh AI Scan'}</span>
              </button>
            </div>

            {error && (
              <div
                role="alert"
                className="mt-4 flex items-center gap-2 rounded-xl border border-amber-500/35 bg-amber-500/10 p-3.5 text-xs text-amber-200"
              >
                <AlertCircle className="h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            {loading ? (
              <div className="mt-4 flex items-center gap-2 text-xs text-[#A1A1AA]">
                <Loader2 className="h-4 w-4 animate-spin text-[#8B5CF6]" />
                <span>Loading AI match ledger...</span>
              </div>
            ) : matches.length === 0 ? (
              <p className="mt-4 rounded-xl border border-white/[0.06] bg-[#09090F]/70 p-5 text-xs text-[#A1A1AA]">
                No matches logged yet for this item. Click &ldquo;Run Fresh AI Scan&rdquo; to
                compare it against all active opposite-type reports.
              </p>
            ) : (
              <div className="mt-4 space-y-4">
                {matches.map((match) => {
                  const counterpart = item.type === 'lost' ? match.foundItem : match.lostItem;
                  if (!counterpart) return null;
                  return (
                    <div
                      key={match.id}
                      className="rounded-xl border border-white/10 bg-[#09090F] p-5"
                    >
                      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                        <div className="flex items-start gap-4">
                          {counterpart.imageUrl && (
                            <img
                              src={counterpart.imageUrl}
                              alt={counterpart.itemName}
                              referrerPolicy="no-referrer"
                              className="h-16 w-20 shrink-0 rounded-lg border border-white/10 object-cover"
                            />
                          )}
                          <div>
                            <div className="flex flex-wrap items-center gap-2 text-xs">
                              <span className="font-mono text-sm font-bold text-[#22C55E] tabular-nums">
                                {match.confidenceScore}% Match
                              </span>
                              <span aria-hidden="true" className="text-[#52525B]">
                                ·
                              </span>
                              <span className="font-mono text-[#A1A1AA] tabular-nums">
                                {counterpart.reportCode}
                              </span>
                              <span aria-hidden="true" className="text-[#52525B]">
                                ·
                              </span>
                              <span className="text-[#C4B5FD]">
                                Status:{' '}
                                {match.status === 'recovered'
                                  ? 'Recovered'
                                  : match.status === 'verified'
                                    ? 'Verified'
                                    : match.status === 'rejected'
                                      ? 'Dismissed'
                                      : 'Pending Review'}
                              </span>
                            </div>
                            <h4 className="mt-1 font-display text-sm font-semibold text-white">
                              {counterpart.itemName}
                            </h4>
                            <p className="mt-1 text-xs text-[#A1A1AA]">
                              {counterpart.location} · {formatRelativeDate(counterpart.eventDate)}
                            </p>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                          {match.status !== 'recovered' && (
                            <button
                              type="button"
                              disabled={updatingMatchId === match.id}
                              onClick={() => handleUpdateMatchStatus(match.id, 'recovered')}
                              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#22C55E]/20 px-3 text-xs font-semibold text-[#4ADE80] hover:bg-[#22C55E]/30 disabled:opacity-50"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Confirm Recovery</span>
                            </button>
                          )}
                          {match.status === 'pending' && (
                            <button
                              type="button"
                              disabled={updatingMatchId === match.id}
                              onClick={() => handleUpdateMatchStatus(match.id, 'verified')}
                              className="inline-flex h-9 items-center rounded-lg border border-white/12 px-3 text-xs font-medium text-white hover:bg-white/5 disabled:opacity-50"
                            >
                              Verify Match
                            </button>
                          )}
                        </div>
                      </div>

                      <p className="mt-3 text-xs leading-relaxed text-[#D4D4D8]">
                        {match.aiReasoning}
                      </p>

                      <div className="mt-4 grid grid-cols-3 gap-4 border-t border-white/[0.06] pt-3 text-xs">
                        <div>
                          <span className="text-[#71717A]">Visual</span>
                          <span className="ml-2 font-mono text-white tabular-nums">
                            {match.visualScore}%
                          </span>
                        </div>
                        <div>
                          <span className="text-[#71717A]">Location</span>
                          <span className="ml-2 font-mono text-white tabular-nums">
                            {match.locationScore}%
                          </span>
                        </div>
                        <div>
                          <span className="text-[#71717A]">Description</span>
                          <span className="ml-2 font-mono text-white tabular-nums">
                            {match.descriptionScore}%
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
