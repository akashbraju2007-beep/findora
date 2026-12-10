import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { api, setMemorySessionToken } from './lib/api';
import { auth, logOutFirebase } from './lib/firebase';
import type { AppView, ItemMatch, ItemReport, PlatformStats, UserProfile } from './lib/types';
import { Navbar } from './components/Navbar';
import { LandingPage } from './components/LandingPage';
import { ReportWizard } from './components/ReportWizard';
import { DiscoverPage } from './components/DiscoverPage';
import { HowItWorksPage } from './components/HowItWorksPage';
import { DashboardPage } from './components/DashboardPage';
import { AuthModal } from './components/AuthModal';
import { ItemDetailModal } from './components/ItemDetailModal';

export default function App() {
  const [activeView, setActiveView] = useState<AppView>('home');
  const [user, setUser] = useState<UserProfile | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [showWelcomePopup, setShowWelcomePopup] = useState(false);

  const [stats, setStats] = useState<PlatformStats | null>(null);
  const [items, setItems] = useState<ItemReport[]>([]);
  const [matches, setMatches] = useState<ItemMatch[]>([]);
  const [unreadNotifications, setUnreadNotifications] = useState(0);

  const [loadingData, setLoadingData] = useState(true);
  const [dataError, setDataError] = useState<string | null>(null);
  const [inspectedItem, setInspectedItem] = useState<ItemReport | null>(null);

  const loadPublicData = useCallback(async () => {
    setLoadingData(true);
    setDataError(null);
    try {
      const [statsRes, itemsRes, matchesRes] = await Promise.all([
        api.getStats(),
        api.getItems(),
        api.getMatches(),
      ]);
      setStats(statsRes);
      setItems(itemsRes.items);
      setMatches(matchesRes.matches);
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'Unable to load FINDORA records.');
    } finally {
      setLoadingData(false);
    }
  }, []);

  const refreshNotificationCount = useCallback(async () => {
    try {
      const dash = await api.getDashboard();
      setUnreadNotifications(dash.notifications.filter((n) => !n.isRead).length);
    } catch {
      // Ignore if unauthenticated
    }
  }, []);

  useEffect(() => {
    loadPublicData();
  }, [loadPublicData]);

  // Listen for Firebase Auth state (Google Sign-In persistence)
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (fbUser) {
        try {
          const me = await api.getMe();
          setUser(me.user);
          refreshNotificationCount();
        } catch {
          // Wait until explicit auth flow
        }
      }
    });
    return () => unsubscribe();
  }, [refreshNotificationCount]);

  const handleNavigate = (view: AppView) => {
    setActiveView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAuthSuccess = (authenticatedUser: UserProfile) => {
    setUser(authenticatedUser);
    setShowWelcomePopup(true);
    setActiveView('home');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    refreshNotificationCount();
  };

  const handleLogout = async () => {
    setMemorySessionToken(null);
    try {
      await logOutFirebase();
    } catch {
      // Ignore Firebase signOut if user registered directly
    }
    setUser(null);
    setShowWelcomePopup(false);
    setUnreadNotifications(0);
    if (activeView === 'dashboard') {
      setActiveView('home');
    }
  };

  const handleReportCreated = (newItem: ItemReport, newMatches: ItemMatch[]) => {
    setItems((prev) => [newItem, ...prev.filter((i) => i.id !== newItem.id)]);
    if (newMatches.length > 0) {
      setMatches((prev) => {
        const ids = new Set(newMatches.map((m) => m.id));
        return [...newMatches, ...prev.filter((m) => !ids.has(m.id))];
      });
    }
    loadPublicData();
    if (user) {
      refreshNotificationCount();
    }
  };

  const handleDataMutated = () => {
    loadPublicData();
    if (user) {
      refreshNotificationCount();
    }
  };

  return (
    <div className="min-h-screen bg-[#09090F] text-white">
      <Navbar
        activeView={activeView}
        user={user}
        unreadNotifications={unreadNotifications}
        onNavigate={handleNavigate}
        onOpenAuth={() => setAuthModalOpen(true)}
      />

      <main>
        {activeView === 'home' && (
          <LandingPage
            user={user}
            showWelcomePopup={showWelcomePopup}
            onDismissWelcome={() => setShowWelcomePopup(false)}
            stats={stats}
            matches={matches}
            onNavigate={handleNavigate}
            onInspectItem={setInspectedItem}
          />
        )}

        {activeView === 'report-lost' && (
          <ReportWizard
            key="wizard-lost"
            type="lost"
            user={user}
            onReportCreated={handleReportCreated}
            onInspectItem={setInspectedItem}
            onNavigate={handleNavigate}
          />
        )}

        {activeView === 'report-found' && (
          <ReportWizard
            key="wizard-found"
            type="found"
            user={user}
            onReportCreated={handleReportCreated}
            onInspectItem={setInspectedItem}
            onNavigate={handleNavigate}
          />
        )}

        {activeView === 'discover' && (
          <DiscoverPage
            items={items}
            loading={loadingData}
            error={dataError}
            onRetry={loadPublicData}
            onInspectItem={setInspectedItem}
            onNavigate={handleNavigate}
          />
        )}

        {activeView === 'how-it-works' && <HowItWorksPage onNavigate={handleNavigate} />}

        {activeView === 'dashboard' && (
          <DashboardPage
            user={user}
            onLogout={handleLogout}
            onOpenAuth={() => setAuthModalOpen(true)}
            onInspectItem={setInspectedItem}
            onNavigate={handleNavigate}
            onDataMutated={handleDataMutated}
          />
        )}
      </main>

      <AuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onAuthSuccess={handleAuthSuccess}
      />

      <ItemDetailModal
        item={inspectedItem}
        user={user}
        onClose={() => setInspectedItem(null)}
        onOpenAuth={() => setAuthModalOpen(true)}
        onMatchUpdated={handleDataMutated}
      />
    </div>
  );
}
