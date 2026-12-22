import {
  BarChart3,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  LayoutDashboard,
  Moon,
  Settings,
  Sun,
  Table2,
} from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { useAttendanceStore } from '../../hooks/useAttendanceStore';
import type { NavPage } from '../../types/attendance';
import { cn } from '../../utils/cn';

interface NavItem {
  id: NavPage;
  label: string;
  shortLabel: string;
  icon: ReactNode;
}

const NAV_ITEMS: NavItem[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    shortLabel: 'Home',
    icon: <LayoutDashboard className="h-5 w-5" />,
  },
  {
    id: 'calendar',
    label: '365-Day Calendar',
    shortLabel: 'Calendar',
    icon: <CalendarDays className="h-5 w-5" />,
  },
  {
    id: 'analytics',
    label: 'Subjects & Analytics',
    shortLabel: 'Analytics',
    icon: <BarChart3 className="h-5 w-5" />,
  },
  {
    id: 'timetable',
    label: 'Semesters & Timetable',
    shortLabel: 'Timetable',
    icon: <Table2 className="h-5 w-5" />,
  },
  {
    id: 'settings',
    label: 'Settings & Holidays',
    shortLabel: 'Settings',
    icon: <Settings className="h-5 w-5" />,
  },
];

export function AppShell({ children }: { children: ReactNode }) {
  const {
    state,
    activeSemester,
    activeNav,
    setActiveNav,
    updateSettings,
    setSemesterBatch,
  } = useAttendanceStore();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const toggleTheme = () => {
    updateSettings({
      theme: state.settings.theme === 'dark' ? 'light' : 'dark',
    });
  };

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'no-print sticky top-0 hidden h-screen shrink-0 flex-col border-r border-slate-200 bg-white transition-all duration-200 dark:border-slate-800 dark:bg-slate-900 md:flex',
          sidebarCollapsed ? 'w-[74px]' : 'w-64',
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-200 px-3.5 dark:border-slate-800">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
              <GraduationCap className="h-5 w-5" />
            </div>
            {!sidebarCollapsed && (
              <div className="min-w-0">
                <p className="truncate text-sm font-bold tracking-tight">
                  Attend365
                </p>
                <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                  Dec 2026 – Nov 2027
                </p>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={() => setSidebarCollapsed((c) => !c)}
            aria-label={
              sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'
            }
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            {sidebarCollapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>
        </div>

        <nav className="flex-1 space-y-1 p-2.5" aria-label="Primary Navigation">
          {NAV_ITEMS.map((item) => {
            const active = activeNav === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveNav(item.id)}
                title={sidebarCollapsed ? item.label : undefined}
                className={cn(
                  'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition',
                  active
                    ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100',
                  sidebarCollapsed && 'justify-center px-2',
                )}
              >
                <span className="shrink-0">{item.icon}</span>
                {!sidebarCollapsed && (
                  <span className="truncate">{item.label}</span>
                )}
              </button>
            );
          })}
        </nav>

        {!sidebarCollapsed && activeSemester && (
          <div className="border-t border-slate-200 p-3 dark:border-slate-800">
            <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/70">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Active Semester
              </p>
              <p className="mt-0.5 truncate text-xs font-bold text-slate-900 dark:text-slate-100">
                {activeSemester.name}
              </p>
              <div className="mt-2 flex items-center justify-between gap-2">
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  Batch
                </span>
                <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 dark:border-slate-700 dark:bg-slate-900">
                  {(['B1', 'B2'] as const).map((batch) => (
                    <button
                      key={batch}
                      type="button"
                      onClick={() => setSemesterBatch(activeSemester.id, batch)}
                      className={cn(
                        'rounded-md px-2 py-0.5 text-[11px] font-semibold transition',
                        activeSemester.activeBatch === batch
                          ? 'bg-indigo-600 text-white'
                          : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100',
                      )}
                    >
                      {batch}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </aside>

      {/* Main Content Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Header */}
        <header className="no-print sticky top-0 z-20 flex h-14 items-center justify-between gap-3 border-b border-slate-200 bg-white/90 px-4 backdrop-blur dark:border-slate-800 dark:bg-slate-900/90 sm:h-16 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-white md:hidden">
              <GraduationCap className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h1 className="truncate text-sm font-bold text-slate-900 dark:text-white sm:text-base">
                {NAV_ITEMS.find((n) => n.id === activeNav)?.label ?? 'Attend365'}
              </h1>
              <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                {activeSemester?.name} &middot; Batch{' '}
                {activeSemester?.activeBatch ?? 'B1'}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {activeSemester && (
              <div className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-700 dark:bg-slate-800 md:hidden">
                {(['B1', 'B2'] as const).map((batch) => (
                  <button
                    key={batch}
                    type="button"
                    onClick={() => setSemesterBatch(activeSemester.id, batch)}
                    className={cn(
                      'rounded-lg px-2 py-1 text-xs font-semibold transition',
                      activeSemester.activeBatch === batch
                        ? 'bg-indigo-600 text-white'
                        : 'text-slate-600 dark:text-slate-300',
                    )}
                  >
                    {batch}
                  </button>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={
                state.settings.theme === 'dark'
                  ? 'Switch to Light Mode'
                  : 'Switch to Dark Mode'
              }
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              {state.settings.theme === 'dark' ? (
                <>
                  <Sun className="h-4 w-4 text-amber-400" />
                  <span className="hidden sm:inline">Light</span>
                </>
              ) : (
                <>
                  <Moon className="h-4 w-4 text-indigo-600" />
                  <span className="hidden sm:inline">Dark</span>
                </>
              )}
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-3 py-4 pb-24 sm:px-6 sm:py-6 md:pb-8">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile Navigation"
        className="no-print fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-slate-200 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95 md:hidden"
      >
        {NAV_ITEMS.map((item) => {
          const active = activeNav === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveNav(item.id)}
              className={cn(
                'flex flex-col items-center justify-center gap-0.5 py-2 text-[10px] font-medium transition',
                active
                  ? 'text-indigo-600 dark:text-indigo-400'
                  : 'text-slate-500 dark:text-slate-400',
              )}
            >
              {item.icon}
              <span className="truncate">{item.shortLabel}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
