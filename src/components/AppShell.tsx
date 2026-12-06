import React from 'react';
import {
  Bell,
  BookOpen,
  Calendar,
  CalendarClock,
  GraduationCap,
  Home,
  Layers,
  User,
} from 'lucide-react';
import { ActiveReminder, AppTab, StudentProfile } from '../types/planner';

interface AppShellProps {
  profile: StudentProfile;
  activeTab: AppTab;
  reminders: ActiveReminder[];
  onTabChange: (tab: AppTab) => void;
  onOpenNotifications: () => void;
  onOpenProfile: () => void;
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{
  id: AppTab;
  label: string;
  mobileLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'dashboard', label: 'Bosh sahifa', mobileLabel: 'Asosiy', icon: Home },
  { id: 'timetable', label: 'Haftalik jadval', mobileLabel: 'Jadval', icon: CalendarClock },
  { id: 'calendar', label: 'Taqvim', mobileLabel: 'Taqvim', icon: Calendar },
  { id: 'exams', label: 'Imtihonlar', mobileLabel: 'Imtihon', icon: GraduationCap },
  { id: 'subjects', label: 'Fanlar', mobileLabel: 'Fanlar', icon: Layers },
];

export function AppShell({
  profile,
  activeTab,
  reminders,
  onTabChange,
  onOpenNotifications,
  onOpenProfile,
  children,
}: AppShellProps) {
  const initials = profile.fullName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase())
    .join('');

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 lg:left-0 bg-white border-r border-slate-200 z-30">
        <div className="px-6 py-5 border-b border-slate-100 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
            <BookOpen className="w-5 h-5" />
          </div>
          <span className="font-display text-lg font-bold text-slate-900 tracking-tight whitespace-nowrap">
            Aqlli Kundalik
          </span>
        </div>

        <nav className="flex-1 p-4 space-y-1" aria-label="Asosiy navigatsiya">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                className={`w-full min-h-[44px] px-3.5 rounded-xl text-sm font-semibold flex items-center gap-3 transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <Icon
                  className={`w-5 h-5 shrink-0 ${
                    active ? 'text-blue-600' : 'text-slate-400'
                  }`}
                />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-100 space-y-2">
          <button
            type="button"
            onClick={onOpenNotifications}
            className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-sm font-semibold text-slate-700 flex items-center justify-between gap-2 transition-colors cursor-pointer"
          >
            <span className="inline-flex items-center gap-2.5">
              <Bell className="w-4 h-4 text-blue-600 shrink-0" />
              <span>Eslatmalar</span>
            </span>
            {reminders.length > 0 && (
              <span className="font-mono text-xs font-bold text-blue-600 tabular-nums">
                {reminders.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenProfile}
            className="w-full min-h-[52px] p-2.5 rounded-xl hover:bg-slate-50 flex items-center gap-3 text-left transition-colors cursor-pointer"
          >
            <div className="w-9 h-9 rounded-xl bg-blue-600 text-white text-xs font-bold flex items-center justify-center shrink-0">
              {initials || <User className="w-4 h-4" />}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-slate-900 truncate">
                {profile.fullName}
              </p>
              <p className="text-xs text-slate-500 truncate">
                {profile.grade}-sinf · {profile.shift}
              </p>
            </div>
          </button>
        </div>
      </aside>

      {/* Mobile Compact Sticky Top Bar (< 8% viewport height) */}
      <header className="lg:hidden sticky top-0 z-30 h-14 bg-white/95 backdrop-blur-md border-b border-slate-200 px-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0">
            <BookOpen className="w-4 h-4" />
          </div>
          <span className="font-display text-base font-bold text-slate-900 truncate whitespace-nowrap">
            Aqlli Kundalik
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onOpenNotifications}
            aria-label="Eslatmalar"
            className="relative min-w-[44px] min-h-[44px] rounded-xl text-slate-600 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
          >
            <Bell className="w-5 h-5" />
            {reminders.length > 0 && (
              <span className="absolute top-2 right-2 min-w-[16px] h-4 px-1 rounded-full bg-rose-600 text-white font-mono text-[10px] font-bold flex items-center justify-center tabular-nums">
                {reminders.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenProfile}
            aria-label="Profil"
            className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center cursor-pointer"
          >
            <span className="w-8 h-8 rounded-lg bg-blue-600 text-white text-xs font-bold flex items-center justify-center">
              {initials || <User className="w-4 h-4" />}
            </span>
          </button>
        </div>
      </header>

      {/* Main Content Workspace */}
      <main className="flex-1 lg:pl-64 pb-24 lg:pb-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
          {children}
        </div>
      </main>

      {/* Mobile Fixed Bottom Navigation Bar */}
      <nav
        aria-label="Mobil navigatsiya"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200 pb-safe"
      >
        <div className="grid grid-cols-5 h-16 items-center">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                className={`h-full flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                  active ? 'text-blue-600' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <Icon className="w-5 h-5 shrink-0" />
                <span className="text-[11px] font-semibold tracking-tight whitespace-nowrap">
                  {item.mobileLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
