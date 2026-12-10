import { useEffect, useState } from 'react';
import {
  Bell,
  CheckCircle2,
  FileText,
  Loader2,
  LogOut,
  ScanLine,
  Trash2,
} from 'lucide-react';
import { api } from '../lib/api';
import { formatRelativeDate } from '../lib/matching';
import type {
  AppView,
  ItemMatch,
  ItemReport,
  UserNotification,
  UserProfile,
} from '../lib/types';

interface DashboardPageProps {
  user: UserProfile | null;
  onLogout: () => void;
  onOpenAuth: () => void;
  onInspectItem: (item: ItemReport) => void;
  onNavigate: (view: AppView) => void;
  onDataMutated: () => void;
}

type DashboardTab = 'reports' | 'matches' | 'notifications';

export function DashboardPage({
  user,
  onLogout,
  onOpenAuth,
  onInspectItem,
  onNavigate,
  onDataMutated,
}: DashboardPageProps) {
  const [tab, setTab] = useState<DashboardTab>('reports');
  const [reports, setReports] = useState<ItemReport[]>([]);
  const [matches, setMatches] = useState<ItemMatch[]>([]);
  const [notifications, setNotifications] = useState<UserNotification[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const loadDashboard = async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      const data = await api.getDashboard();
      setReports(data.reports);
      setMatches(data.matches);
      setNotifications(data.notifications);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load dashboard.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, [user]);

  if (!user) {
    return (
      <section className="mx-auto max-w-xl px-5 py-20 text-center sm:px-8">
        <div className="rounded-2xl border border-white/10 bg-[#12121C] p-10">
          <h1 className="font-display text-2xl font-bold text-white">Register to view your workspace</h1>
          <p className="mt-2 text-sm text-[#A1A1AA]">
            Track your lost &amp; found reports, review AI match alerts, and confirm item
            recoveries in one place.
          </p>
          <button
            type="button"
            onClick={onOpenAuth}
            className="mt-6 inline-flex h-11 items-center rounded-xl bg-[#8B5CF6] px-6 text-sm font-semibold text-white hover:bg-[#7C3AED]"
          >
            Register
          </button>
        </div>
      </section>
    );
  }

  const handleDeleteReport = async (id: number) => {
    setDeletingId(id);
    try {
      await api.deleteItem(id);
      setReports((prev) => prev.filter((r) => r.id !== id));
      onDataMutated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete report.');
    } finally {
      setDeletingId(null);
    }
  };

  const handleMarkRead = async (id: number) => {
    try {
      await api.markNotificationRead(id);
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
      onDataMutated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to mark notification read.');
    }
  };

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <section className="mx-auto max-w-[1160px] px-5 py-10 sm:px-8 sm:py-12">
      {/* User Profile Header */}
      <div className="flex flex-col items-start justify-between gap-6 rounded-2xl border border-white/10 bg-[#12121C] p-6 sm:flex-row sm:items-center">
        <div className="flex items-center gap-4">
          {user.avatarUrl ? (
            <img
              src={user.avatarUrl}
              alt={user.fullName}
              referrerPolicy="no-referrer"
              className="h-14 w-14 rounded-full border border-white/15 object-cover"
            />
          ) : (
            <div className="flex h-14 w-14 items-center justify-center rounded-full border border-[#8B5CF6]/40 bg-[#8B5CF6]/20 font-display text-xl font-bold text-[#C4B5FD]">
              {user.fullName.charAt(0).toUpperCase()}
            </div>
          )}
          <div>
            <h1 className="font-display text-2xl font-bold text-white">{user.fullName}</h1>
            <p className="mt-0.5 text-sm text-[#A1A1AA]">
              {user.email}
              {user.phone ? (
                <>
                  {' '}
                  <span aria-hidden="true">·</span> {user.phone}
                </>
              ) : null}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('report-lost')}
            className="inline-flex h-10 items-center rounded-lg bg-[#8B5CF6] px-4 text-xs font-semibold text-white hover:bg-[#7C3AED]"
          >
            New Lost Report
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-white/12 bg-[#09090F] px-4 text-xs font-medium text-[#D4D4D8] hover:border-red-500/40 hover:text-red-300"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Logout</span>
          </button>
        </div>
      </div>

      {/* Dashboard Tabs */}
      <div className="mt-8 flex flex-wrap items-center gap-2 border-b border-white/[0.08] pb-4">
        <button
          type="button"
          onClick={() => setTab('reports')}
          className={`inline-flex h-10 items-center gap-2 rounded-lg px-4 text-sm font-medium transition-colors ${
            tab === 'reports' ? 'bg-[#8B5CF6] text-white' : 'text-[#A1A1AA] hover:text-white'
          }`}
        >
          <FileText className="h-4 w-4" aria-hidden="true" />
          <span>Report History ({reports.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setTab('matches')}
          className={`inline-flex h-10 items-center gap-2 rounded-lg px-4 text-sm font-medium transition-colors ${
            tab === 'matches' ? 'bg-[#8B5CF6] text-white' : 'text-[#A1A1AA] hover:text-white'
          }`}
        >
          <ScanLine className="h-4 w-4" aria-hidden="true" />
          <span>Matched Items ({matches.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setTab('notifications')}
          className={`inline-flex h-10 items-center gap-2 rounded-lg px-4 text-sm font-medium transition-colors ${
            tab === 'notifications' ? 'bg-[#8B5CF6] text-white' : 'text-[#A1A1AA] hover:text-white'
          }`}
        >
          <Bell className="h-4 w-4" aria-hidden="true" />
          <span>Notifications ({unreadCount} unread)</span>
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-6 rounded-xl border border-red-500/35 bg-red-500/10 p-4 text-sm text-red-200"
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className="mt-10 flex items-center justify-center gap-2 text-sm text-[#A1A1AA]">
          <Loader2 className="h-4 w-4 animate-spin text-[#8B5CF6]" />
          <span>Loading your case ledger...</span>
        </div>
      ) : (
        <div className="mt-6">
          {/* REPORT HISTORY TAB */}
          {tab === 'reports' && (
            <>
              {reports.length === 0 ? (
                <div className="rounded-2xl border border-white/[0.08] bg-[#12121C] p-10 text-center">
                  <p className="text-sm font-medium text-white">No reports submitted yet</p>
                  <p className="mt-1 text-xs text-[#A1A1AA]">
                    File a lost or found item report to start automated AI visual tracking.
                  </p>
                  <div className="mt-5 flex justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => onNavigate('report-lost')}
                      className="inline-flex h-10 items-center rounded-lg bg-[#8B5CF6] px-4 text-xs font-semibold text-white"
                    >
                      Report Lost Item
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate('report-found')}
                      className="inline-flex h-10 items-center rounded-lg border border-white/15 px-4 text-xs font-semibold text-white"
                    >
                      Report Found Item
                    </button>
                  </div>
                </div>
              ) : (
                <div className="divide-y divide-white/[0.08] overflow-hidden rounded-2xl border border-white/[0.08] bg-[#12121C]">
                  {reports.map((report) => (
                    <div
                      key={report.id}
                      className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
                    >
                      <div className="flex items-center gap-4 min-w-0">
                        {report.imageUrl && (
                          <img
                            src={report.imageUrl}
                            alt={report.itemName}
                            referrerPolicy="no-referrer"
                            className="h-14 w-18 shrink-0 rounded-lg border border-white/10 object-cover"
                          />
                        )}
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-[#A1A1AA]">
                            <span
                              className={
                                report.type === 'lost' ? 'text-[#C4B5FD]' : 'text-[#22D3EE]'
                              }
                            >
                              {report.type === 'lost' ? 'Lost' : 'Found'}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">{report.reportCode}</span>
                            <span aria-hidden="true">·</span>
                            <span>{report.category}</span>
                          </div>
                          <p className="mt-1 truncate font-display text-sm font-semibold text-white">
                            {report.itemName}
                          </p>
                          <p className="mt-0.5 truncate text-xs text-[#71717A]">
                            {report.location} · {formatRelativeDate(report.eventDate)}
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => onInspectItem(report)}
                          className="inline-flex h-9 items-center rounded-lg border border-white/12 bg-[#09090F] px-3.5 text-xs font-medium text-white hover:border-[#8B5CF6]/60"
                        >
                          Inspect
                        </button>
                        <button
                          type="button"
                          disabled={deletingId === report.id}
                          onClick={() => handleDeleteReport(report.id)}
                          aria-label={`Delete report ${report.itemName}`}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 text-[#A1A1AA] hover:border-red-500/40 hover:text-red-400 disabled:opacity-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {/* MATCHED ITEMS TAB */}
          {tab === 'matches' && (
            <>
              {matches.length === 0 ? (
                <div className="rounded-2xl border border-white/[0.08] bg-[#12121C] p-10 text-center">
                  <p className="text-sm font-medium text-white">No AI matches linked yet</p>
                  <p className="mt-1 text-xs text-[#A1A1AA]">
                    Whenever our AI detects a strong match for your reports, it will appear here.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {matches.map((match) => (
                    <div
                      key={match.id}
                      className="rounded-2xl border border-white/[0.08] bg-[#12121C] p-5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-mono font-semibold text-[#22C55E] tabular-nums">
                          {match.confidenceScore}% AI Confidence
                        </span>
                        <span className="text-[#A1A1AA]">Status: {match.status}</span>
                      </div>
                      <p className="mt-2 font-display text-base font-semibold text-white">
                        {match.lostItem?.itemName} ↔ {match.foundItem?.itemName}
                      </p>
                      <p className="mt-1.5 text-xs leading-relaxed text-[#A1A1AA]">
                        {match.aiReasoning}
                      </p>
                      {match.lostItem && (
                        <button
                          type="button"
                          onClick={() => onInspectItem(match.lostItem!)}
                          className="mt-4 inline-flex h-9 items-center rounded-lg bg-[#8B5CF6] px-4 text-xs font-semibold text-white hover:bg-[#7C3AED]"
                        >
                          Open Match Dossier
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {/* NOTIFICATIONS TAB */}
          {tab === 'notifications' && (
            <>
              {notifications.length === 0 ? (
                <div className="rounded-2xl border border-white/[0.08] bg-[#12121C] p-10 text-center">
                  <p className="text-sm font-medium text-white">All caught up</p>
                  <p className="mt-1 text-xs text-[#A1A1AA]">
                    AI match alerts and case status updates will appear here.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-white/[0.08] overflow-hidden rounded-2xl border border-white/[0.08] bg-[#12121C]">
                  {notifications.map((notif) => (
                    <div
                      key={notif.id}
                      className={`flex flex-col justify-between gap-3 p-5 sm:flex-row sm:items-center ${
                        notif.isRead ? 'opacity-65' : ''
                      }`}
                    >
                      <div>
                        <p className="text-sm font-semibold text-white">{notif.title}</p>
                        <p className="mt-1 text-xs text-[#A1A1AA]">{notif.message}</p>
                        <p className="mt-1 font-mono text-[11px] text-[#71717A] tabular-nums">
                          {formatRelativeDate(notif.createdAt)}
                        </p>
                      </div>
                      {!notif.isRead && (
                        <button
                          type="button"
                          onClick={() => handleMarkRead(notif.id)}
                          className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-white/12 px-3 text-xs font-medium text-white hover:bg-white/5"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5 text-[#22C55E]" aria-hidden="true" />
                          <span>Mark read</span>
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      )}
    </section>
  );
}
