import type { User } from 'firebase/auth';
import { LogOut, Menu, X } from 'lucide-react';
import { useState } from 'react';
import { DEFAULT_SITE_SETTINGS, type PortalTab } from '../types';
import { PWAInstallButton } from './PWAInstallButton';

const NAV_ITEMS: Array<{ id: Exclude<PortalTab, 'admin'>; label: string }> = [
  { id: 'homework', label: 'Homework' },
  { id: 'diary', label: 'Daily Diary' },
  { id: 'timetable', label: 'Timetable' },
  { id: 'doubt-solver', label: 'AI Tutor' },
];

interface TopHeaderProps {
  activeTab: PortalTab;
  onSelectTab: (tab: Exclude<PortalTab, 'admin'>) => void;
  user: User | null;
  authLoading: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
  schoolName?: string;
  logoUrl?: string;
}

export function TopHeader({
  activeTab,
  onSelectTab,
  user,
  authLoading,
  onSignIn,
  onSignOut,
  schoolName = DEFAULT_SITE_SETTINGS.schoolName,
  logoUrl = DEFAULT_SITE_SETTINGS.logoUrl,
}: TopHeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (id: Exclude<PortalTab, 'admin'>) => {
    onSelectTab(id);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#060D18]/95 backdrop-blur-md border-b border-[#1B2F4A]">
      {/* Subtle glacial frost hairline accent along the top edge */}
      <div
        aria-hidden="true"
        className="h-[2px] w-full bg-gradient-to-r from-[#0EA5E9] via-[#BAE6FD] to-[#6366F1]"
      />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4 md:gap-8">
        {/* Zone 1: Brand wordmark */}
        <button
          type="button"
          onClick={() => handleNav('homework')}
          className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 cursor-pointer group focus-visible:outline-2 focus-visible:outline-offset-4 rounded-md"
        >
          <img
            src={logoUrl}
            alt={`${schoolName} logo`}
            referrerPolicy="no-referrer"
            className="w-8 h-8 rounded-md object-cover bg-[#060D18] shrink-0"
          />
          <span className="font-display text-lg font-semibold tracking-tight text-slate-50 group-hover:text-sky-200 transition-colors">
            {schoolName}
          </span>
        </button>

        {/* Zone 2: 4 clean public navigation links (Admin is hidden behind /admin) */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative py-2 text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  isActive
                    ? 'text-sky-300'
                    : 'text-slate-300/80 hover:text-slate-100'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 right-0 -bottom-[17px] h-0.5 bg-sky-300"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Install App + Single primary action */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <PWAInstallButton />
          {authLoading ? (
            <div className="h-9 w-24 rounded-lg bg-[#112238] animate-pulse" />
          ) : user ? (
            <button
              type="button"
              onClick={onSignOut}
              aria-label={`Sign out ${user.displayName || user.email || 'user'}`}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-200 border border-[#284466] hover:border-sky-300/60 hover:text-white rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span className="max-w-[110px] truncate">
                {user.displayName?.split(' ')[0] || 'Account'}
              </span>
              <LogOut className="w-3.5 h-3.5 text-slate-400" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              className="px-4 py-2 text-xs font-semibold text-[#060D18] bg-sky-300 hover:bg-sky-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Sign In
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="md:hidden p-2 text-slate-200 hover:text-white border border-[#1B2F4A] rounded-lg cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden bg-[#091321] border-t border-[#1B2F4A] px-4 py-3 grid grid-cols-2 gap-1.5"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`px-3 py-2.5 text-sm font-medium rounded-lg text-left transition-colors whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'bg-sky-300/15 text-sky-200'
                    : 'text-slate-300 hover:bg-[#112238] hover:text-white'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      )}
    </header>
  );
}
