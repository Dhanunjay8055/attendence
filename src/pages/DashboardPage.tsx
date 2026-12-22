import {
  AlertTriangle,
  Ban,
  Briefcase,
  CalendarDays,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  ExternalLink,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { useMemo } from 'react';
import { AttendanceRing } from '../components/common/AttendanceRing';
import { EmptyState } from '../components/common/EmptyState';
import { ScopeSelector } from '../components/common/ScopeSelector';
import { StatusBadge, ZoneBadge } from '../components/common/StatusBadge';
import { useAttendanceStore } from '../hooks/useAttendanceStore';
import type { AttendanceStatus } from '../types/attendance';
import { computeAnalytics } from '../utils/attendanceEngine';
import { cn } from '../utils/cn';
import {
  clampToAcademicYear,
  formatDisplayDate,
  getTodayLocalDateStr,
  isWithinAcademicYear,
} from '../utils/dateUtils';
import { resolveDay } from '../utils/scheduleResolver';

export function DashboardPage() {
  const {
    state,
    scopeFilter,
    setActiveNav,
    openDayDrawer,
    setBlockStatus,
    markAllDay,
  } = useAttendanceStore();

  const analytics = useMemo(
    () => computeAnalytics(state, scopeFilter),
    [state, scopeFilter],
  );

  const localToday = getTodayLocalDateStr();
  const isTodayInAcademicYear = isWithinAcademicYear(localToday);
  const quickMarkDate = clampToAcademicYear(localToday);

  const todayResolved = useMemo(
    () =>
      resolveDay({
        date: quickMarkDate,
        semesters: state.semesters,
        periodTimings: state.periodTimings,
        holidays: state.holidays,
        dayRecords: state.dayRecords,
        countingMode: state.settings.countingMode,
        odRule: state.settings.odRule,
        preferredSemesterId: state.settings.activeSemesterId,
      }),
    [state, quickMarkDate],
  );

  const { overall } = analytics;
  const { targetPercentage, condonationPercentage } = state.settings;

  const recoverySubjects = useMemo(
    () =>
      analytics.subjects
        .filter((s) => s.trackInStats && s.conducted > 0 && s.mustAttend !== null)
        .sort((a, b) => (a.percentage ?? 0) - (b.percentage ?? 0)),
    [analytics.subjects],
  );

  const safeSkipSubjects = useMemo(
    () =>
      analytics.subjects
        .filter(
          (s) =>
            s.trackInStats &&
            s.conducted > 0 &&
            s.safeToSkip !== null &&
            s.mustAttend === null,
        )
        .sort((a, b) => (b.safeToSkip ?? 0) - (a.safeToSkip ?? 0)),
    [analytics.subjects],
  );

  const handleQuickMark = (
    block: (typeof todayResolved.blocks)[number],
    status: AttendanceStatus,
  ) => {
    setBlockStatus(quickMarkDate, block.periodNumbers, status, {
      subjectId: block.subjectId,
      subjectCode: block.subjectCode,
      subjectName: block.subjectName,
      category: block.category,
      color: block.color,
    });
  };

  return (
    <div className="space-y-6">
      {/* Scope & Formula Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white sm:text-xl">
            Attendance Overview
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Academic Year: Dec 1, 2026 &ndash; Nov 30, 2027 (365 Days)
          </p>
        </div>
        <ScopeSelector />
      </div>

      {/* Hero Summary + KPIs */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="flex flex-col items-center justify-between gap-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:flex-row lg:col-span-5">
          <AttendanceRing
            percentage={overall.percentage}
            zone={overall.zone}
            subtitle={
              state.settings.countingMode === 'period' ? 'Periods' : 'Sessions'
            }
          />

          <div className="flex flex-1 flex-col items-center text-center sm:items-start sm:text-left">
            <ZoneBadge
              zone={overall.zone}
              targetPct={targetPercentage}
              condonationPct={condonationPercentage}
            />

            <p className="mt-3 text-sm font-semibold text-slate-800 dark:text-slate-100">
              {overall.conducted === 0
                ? 'Start marking daily classes to see your live percentage.'
                : `${overall.attended} attended out of ${overall.conducted} conducted`}
            </p>

            {overall.conducted > 0 && (
              <div className="mt-2.5 w-full rounded-xl bg-slate-50 px-3 py-2 text-xs dark:bg-slate-800/70">
                {overall.cannotRecover100 ? (
                  <span className="font-semibold text-rose-600 dark:text-rose-400">
                    Target 100% cannot recover past absences.
                  </span>
                ) : overall.mustAttend !== null ? (
                  <span className="font-semibold text-rose-600 dark:text-rose-400">
                    Must attend <strong>{overall.mustAttend}</strong>{' '}
                    consecutive class{overall.mustAttend === 1 ? '' : 'es'} to
                    reach {targetPercentage}%.
                  </span>
                ) : overall.safeToSkip !== null ? (
                  <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                    Safe to miss up to <strong>{overall.safeToSkip}</strong>{' '}
                    upcoming class{overall.safeToSkip === 1 ? '' : 'es'} while
                    staying &ge; {targetPercentage}%.
                  </span>
                ) : null}
              </div>
            )}
          </div>
        </div>

        {/* KPI Grid */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:col-span-7">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Present
            </p>
            <p className="mt-1.5 text-2xl font-bold text-emerald-600 dark:text-emerald-400">
              {overall.present}
            </p>
            <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
              + {overall.od} OD ({state.settings.odRule === 'present' ? 'incl.' : 'excl.'})
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Absent
            </p>
            <p className="mt-1.5 text-2xl font-bold text-rose-600 dark:text-rose-400">
              {overall.absent}
            </p>
            <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
              {overall.cancelled} cancelled
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Conducted
            </p>
            <p className="mt-1.5 text-2xl font-bold text-slate-900 dark:text-white">
              {overall.conducted}
            </p>
            <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
              {analytics.markedDaysCount} marked day(s)
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Unmarked Days
            </p>
            <p className="mt-1.5 text-2xl font-bold text-indigo-600 dark:text-indigo-400">
              {analytics.unmarkedWorkingDaysCount}
            </p>
            <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
              {analytics.holidaysCount} holidays / off
            </p>
          </div>
        </div>
      </div>

      {/* Main Lower Grid: Today's Classes Quick-Mark + Alerts */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Today's Classes Quick-Mark Card */}
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-5 lg:col-span-7">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  {isTodayInAcademicYear
                    ? "Today's Classes"
                    : 'Quick-Mark Day Preview'}
                </h3>
              </div>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {formatDisplayDate(quickMarkDate)} &middot;{' '}
                {todayResolved.semester?.name ?? 'Semester Break'}
                {!isTodayInAcademicYear
                  ? ` (Today ${localToday} is outside Dec 2026–Nov 2027)`
                  : ''}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {!todayResolved.isHoliday && todayResolved.blocks.length > 0 && (
                <button
                  type="button"
                  onClick={() => markAllDay(quickMarkDate, 'present')}
                  className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  <Check className="h-3.5 w-3.5" />
                  All Present
                </button>
              )}
              <button
                type="button"
                onClick={() => openDayDrawer(quickMarkDate)}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <span>Open Day Drawer</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="mt-4 space-y-2.5">
            {todayResolved.isHoliday ? (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 text-center text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-300">
                <p className="font-semibold">
                  {todayResolved.holidayReason ?? 'Holiday / Weekly Off'}
                </p>
                <p className="mt-1 text-slate-500 dark:text-slate-400">
                  No regular classes scheduled. Open the Day Drawer to add an
                  extra/makeup class if needed.
                </p>
              </div>
            ) : todayResolved.blocks.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 p-5 text-center text-xs text-slate-500 dark:border-slate-700 dark:text-slate-400">
                No classes scheduled for this day.
              </div>
            ) : (
              todayResolved.blocks.map((block) => (
                <div
                  key={block.blockKey}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-950/50"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: block.color }}
                      />
                      <span className="font-mono text-[11px] font-bold text-slate-600 dark:text-slate-300">
                        {block.periodLabel}
                      </span>
                      <span className="text-[11px] text-slate-400">
                        {block.timeRange}
                      </span>
                      {block.room && (
                        <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                          {block.room}
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 truncate text-sm font-bold text-slate-900 dark:text-white">
                      {block.subjectCode}{' '}
                      <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                        {block.subjectName}
                      </span>
                    </p>
                  </div>

                  <div className="flex items-center gap-1">
                    {(
                      [
                        {
                          status: 'present',
                          label: 'P',
                          icon: <Check className="h-3 w-3" />,
                          active: 'bg-emerald-600 text-white border-emerald-600',
                        },
                        {
                          status: 'absent',
                          label: 'A',
                          icon: <X className="h-3 w-3" />,
                          active: 'bg-rose-600 text-white border-rose-600',
                        },
                        {
                          status: 'cancelled',
                          label: 'C',
                          icon: <Ban className="h-3 w-3" />,
                          active: 'bg-slate-600 text-white border-slate-600',
                        },
                        {
                          status: 'od',
                          label: 'OD',
                          icon: <Briefcase className="h-3 w-3" />,
                          active: 'bg-blue-600 text-white border-blue-600',
                        },
                      ] as const
                    ).map((btn) => (
                      <button
                        key={btn.status}
                        type="button"
                        onClick={() => handleQuickMark(block, btn.status)}
                        className={cn(
                          'inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-xs font-semibold transition',
                          block.effectiveStatus === btn.status
                            ? btn.active
                            : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800',
                        )}
                      >
                        {btn.icon}
                        <span>{btn.label}</span>
                      </button>
                    ))}
                    {block.effectiveStatus === 'mixed' && (
                      <StatusBadge status="mixed" compact />
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        {/* Safe-to-Skip / Recovery Alerts */}
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-5 lg:col-span-5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Skip &amp; Recovery Alerts
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setActiveNav('analytics')}
              className="text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
            >
              Full Analytics &rarr;
            </button>
          </div>

          <div className="mt-4">
            {overall.conducted === 0 ? (
              <EmptyState
                icon={<ClipboardCheck className="h-6 w-6" />}
                title="No attendance marked yet"
                description="Every day starts clean. Mark today's classes on the left or open the 365-Day Calendar to log attendance."
                action={
                  <button
                    type="button"
                    onClick={() => setActiveNav('calendar')}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                  >
                    <CalendarDays className="h-4 w-4" />
                    Open 365-Day Calendar
                  </button>
                }
              />
            ) : (
              <div className="space-y-3">
                {recoverySubjects.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400">
                      Needs Recovery (&lt; {targetPercentage}%)
                    </p>
                    {recoverySubjects.map((sub) => (
                      <div
                        key={`${sub.semesterId}-${sub.subjectId}`}
                        className="flex items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50/70 px-3 py-2 text-xs dark:border-rose-900/60 dark:bg-rose-950/30"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-rose-600 dark:text-rose-400" />
                            <span className="truncate font-bold text-slate-900 dark:text-white">
                              {sub.code}
                            </span>
                            <span className="font-semibold text-rose-700 dark:text-rose-300">
                              {sub.percentage?.toFixed(1)}%
                            </span>
                          </div>
                          <p className="truncate text-[11px] text-slate-600 dark:text-slate-400">
                            {sub.attended}/{sub.conducted} attended
                          </p>
                        </div>

                        <span className="shrink-0 rounded-lg bg-rose-600 px-2 py-1 text-[11px] font-bold text-white">
                          Attend {sub.mustAttend}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {safeSkipSubjects.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                      Safe Buffer (&ge; {targetPercentage}%)
                    </p>
                    {safeSkipSubjects.slice(0, 5).map((sub) => (
                      <div
                        key={`${sub.semesterId}-${sub.subjectId}`}
                        className="flex items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/60 px-3 py-2 text-xs dark:border-emerald-900/60 dark:bg-emerald-950/20"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                            <span className="truncate font-bold text-slate-900 dark:text-white">
                              {sub.code}
                            </span>
                            <span className="font-semibold text-emerald-700 dark:text-emerald-300">
                              {sub.percentage?.toFixed(1)}%
                            </span>
                          </div>
                          <p className="truncate text-[11px] text-slate-600 dark:text-slate-400">
                            {sub.attended}/{sub.conducted} attended
                          </p>
                        </div>

                        <span className="shrink-0 rounded-lg bg-emerald-600/15 px-2 py-1 text-[11px] font-bold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300">
                          Skip {sub.safeToSkip}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {recoverySubjects.length === 0 && safeSkipSubjects.length === 0 && (
                  <div className="flex items-center gap-2 rounded-xl bg-slate-50 p-3 text-xs text-slate-600 dark:bg-slate-800/50 dark:text-slate-300">
                    <ShieldCheck className="h-4 w-4 text-emerald-500" />
                    <span>All marked subjects are tracking cleanly.</span>
                  </div>
                )}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
