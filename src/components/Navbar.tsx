import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import type { AppView, UserProfile } from '../lib/types';

interface NavbarProps {
  activeView: AppView;
  user: UserProfile | null;
  unreadNotifications: number;
  onNavigate: (view: AppView) => void;
  onOpenAuth: () => void;
}

const NAV_LINKS: Array<{ view: AppView; label: string }> = [
  { view: 'home', label: 'Home' },
  { view: 'report-lost', label: 'Report Lost' },
  { view: 'report-found', label: 'Report Found' },
  { view: 'discover', label: 'Discover Items' },
  { view: 'how-it-works', label: 'How It Works' },
];

export function Navbar({
  activeView,
  user,
  unreadNotifications,
  onNavigate,
  onOpenAuth,
}: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLinkClick = (view: AppView) => {
    setMobileMenuOpen(false);
    onNavigate(view);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#09090F]/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between gap-8 px-5 sm:px-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleLinkClick('home')}
          className="flex shrink-0 items-center gap-2.5 text-left whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6] rounded-md"
        >
          <span
            aria-hidden="true"
            className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/15 bg-gradient-to-br from-[#8B5CF6]/30 to-[#06B6D4]/20"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
              <circle cx="11" cy="11" r="6.5" stroke="#FFFFFF" strokeWidth="2" />
              <circle cx="11" cy="11" r="2.2" fill="#06B6D4" />
              <path d="M16 16L20.5 20.5" stroke="#8B5CF6" strokeWidth="2.2" strokeLinecap="round" />
            </svg>
          </span>
          <span className="font-display text-lg font-bold tracking-tight text-white">
            FINDORA
          </span>
        </button>

        {/* Zone 2: Clean Single-Line Navigation Links */}
        <nav
          aria-label="Primary Navigation"
          className="hidden lg:flex items-center gap-7"
        >
          {NAV_LINKS.map((link) => {
            const isActive = activeView === link.view;
            return (
              <button
                key={link.view}
                type="button"
                onClick={() => handleLinkClick(link.view)}
                className={`relative py-1 text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6] rounded-sm ${
                  isActive ? 'text-white' : 'text-[#A1A1AA] hover:text-white'
                }`}
              >
                {link.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute right-0 -bottom-[19px] left-0 h-[2px] bg-gradient-to-r from-[#8B5CF6] to-[#06B6D4]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="flex shrink-0 items-center gap-3">
          {user ? (
            <button
              type="button"
              onClick={() => handleLinkClick('dashboard')}
              className="inline-flex h-10 items-center gap-2.5 rounded-lg border border-white/12 bg-[#12121C] px-3.5 text-sm font-medium text-white whitespace-nowrap shrink-0 transition-colors hover:border-[#8B5CF6]/60 hover:bg-[#181826] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]"
            >
              {user.avatarUrl ? (
                <img
                  src={user.avatarUrl}
                  alt={user.fullName}
                  referrerPolicy="no-referrer"
                  className="h-6 w-6 rounded-full object-cover"
                />
              ) : (
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#8B5CF6]/25 text-xs font-semibold text-[#C4B5FD]">
                  {user.fullName.charAt(0).toUpperCase()}
                </span>
              )}
              <span className="max-w-[120px] truncate">{user.fullName.split(' ')[0]}</span>
              {unreadNotifications > 0 && (
                <span className="font-mono text-xs text-[#06B6D4] tabular-nums">
                  ({unreadNotifications})
                </span>
              )}
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="inline-flex h-10 items-center justify-center rounded-lg bg-[#8B5CF6] px-4 text-sm font-medium text-white whitespace-nowrap shrink-0 transition-all duration-150 hover:bg-[#7C3AED] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6] focus-visible:ring-offset-2 focus-visible:ring-offset-[#09090F]"
            >
              Login / Sign Up
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 text-[#A1A1AA] hover:text-white lg:hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Responsive Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <nav
          aria-label="Mobile Navigation"
          className="border-t border-white/[0.08] bg-[#0D0D16] px-5 py-4 lg:hidden"
        >
          <div className="flex flex-col gap-1">
            {NAV_LINKS.map((link) => {
              const isActive = activeView === link.view;
              return (
                <button
                  key={link.view}
                  type="button"
                  onClick={() => handleLinkClick(link.view)}
                  className={`flex h-11 items-center rounded-lg px-3 text-left text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-[#8B5CF6]/15 text-white'
                      : 'text-[#A1A1AA] hover:bg-white/5 hover:text-white'
                  }`}
                >
                  {link.label}
                </button>
              );
            })}
            {user && (
              <button
                type="button"
                onClick={() => handleLinkClick('dashboard')}
                className={`flex h-11 items-center rounded-lg px-3 text-left text-sm font-medium transition-colors ${
                  activeView === 'dashboard'
                    ? 'bg-[#8B5CF6]/15 text-white'
                    : 'text-[#A1A1AA] hover:bg-white/5 hover:text-white'
                }`}
              >
                Investigator Dashboard
              </button>
            )}
          </div>
        </nav>
      )}
    </header>
  );
}
