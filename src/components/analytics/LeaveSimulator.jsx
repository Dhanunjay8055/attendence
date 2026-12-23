import { Calculator, CalendarRange, TrendingDown, TrendingUp } from 'lucide-react';
import { useMemo, useState } from 'react';
import { ATTENDANCE_ZONE } from '../../constants/attendance';
import { useAttendanceStore } from '../../hooks/useAttendanceStore';
import { simulateLeaveRange } from '../../utils/attendanceEngine';
import { cn } from '../../utils/cn';
import {
  ACADEMIC_END_DATE,
  ACADEMIC_START_DATE,
  addDays,
  clampToAcademicYear,
  getTodayLocalDateStr,
} from '../../utils/dateUtils';
import { ZoneBadge } from '../common/StatusBadge';

export function LeaveSimulator() {
  const { state, scopeFilter } = useAttendanceStore();
  const defaultFrom = clampToAcademicYear(getTodayLocalDateStr());
  const defaultTo = clampToAcademicYear(addDays(defaultFrom, 4));

  const [fromDate, setFromDate] = useState(defaultFrom);
  const [toDate, setToDate] = useState(defaultTo);
  const [mode, setMode] = useState('absent');

  const safeFrom = fromDate <= toDate ? fromDate : toDate;
  const safeTo = toDate >= fromDate ? toDate : fromDate;

  const result = useMemo(
    () =>
      simulateLeaveRange({
        state,
        scope: scopeFilter,
        fromDate: safeFrom,
        toDate: safeTo,
        mode,
      }),
    [state, scopeFilter, safeFrom, safeTo, mode],
  );

  const delta =
    result.currentOverall.percentage !== null &&
    result.projectedOverall.percentage !== null
      ? result.projectedOverall.percentage - result.currentOverall.percentage
      : null;

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/70 dark:text-indigo-400">
            <Calculator className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              What-If Leave &amp; Recovery Simulator
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Preview attendance impact across scheduled classes (auto-skips
              Sundays &amp; holidays).
            </p>
          </div>
        </div>

        <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-0.5 text-xs dark:border-slate-700 dark:bg-slate-800">
          <button
            type="button"
            onClick={() => setMode('absent')}
            className={cn(
              'rounded-lg px-3 py-1.5 font-semibold transition',
              mode === 'absent'
                ? 'bg-rose-600 text-white'
                : 'text-slate-600 dark:text-slate-300',
            )}
          >
            Simulate Leave (Absent)
          </button>
          <button
            type="button"
            onClick={() => setMode('present')}
            className={cn(
              'rounded-lg px-3 py-1.5 font-semibold transition',
              mode === 'present'
                ? 'bg-emerald-600 text-white'
                : 'text-slate-600 dark:text-slate-300',
            )}
          >
            Simulate Attend All
          </button>
        </div>
      </div>

      {/* Controls */}
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
          <span className="mb-1 block">From Date</span>
          <input
            type="date"
            min={ACADEMIC_START_DATE}
            max={ACADEMIC_END_DATE}
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          />
        </label>

        <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
          <span className="mb-1 block">To Date</span>
          <input
            type="date"
            min={ACADEMIC_START_DATE}
            max={ACADEMIC_END_DATE}
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          />
        </label>

        <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 dark:border-slate-800 dark:bg-slate-800/60">
          <CalendarRange className="h-5 w-5 shrink-0 text-indigo-500" />
          <div className="text-xs">
            <p className="font-bold text-slate-900 dark:text-white">
              {result.simulatedClassesCount}{' '}
              {state.settings.countingMode === 'period' ? 'periods' : 'sessions'}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {result.workingDays} working day(s), {result.skippedOffDays} off
            </p>
          </div>
        </div>
      </div>

      {/* Overall Projection Banner */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50/80 p-4 dark:border-slate-800 dark:bg-slate-950/60">
        <div className="flex flex-wrap items-center gap-4">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Current
            </p>
            <p className="text-xl font-bold text-slate-900 dark:text-white">
              {result.currentOverall.percentage === null
                ? '—'
                : `${result.currentOverall.percentage.toFixed(2)}%`}
            </p>
          </div>

          <div className="text-slate-400">&rarr;</div>

          <div>
            <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Projected
            </p>
            <div className="flex items-center gap-2">
              <p className="text-xl font-bold text-slate-900 dark:text-white">
                {result.projectedOverall.percentage === null
                  ? '—'
                  : `${result.projectedOverall.percentage.toFixed(2)}%`}
              </p>
              {delta !== null && (
                <span
                  className={cn(
                    'inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-xs font-semibold',
                    delta >= 0
                      ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                      : 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300',
                  )}
                >
                  {delta >= 0 ? (
                    <TrendingUp className="h-3 w-3" />
                  ) : (
                    <TrendingDown className="h-3 w-3" />
                  )}
                  {delta >= 0 ? '+' : ''}
                  {delta.toFixed(2)}%
                </span>
              )}
            </div>
          </div>
        </div>

        <ZoneBadge
          zone={result.projectedOverall.zone}
          targetPct={state.settings.targetPercentage}
          condonationPct={state.settings.condonationPercentage}
        />
      </div>

      {/* Subject-wise Projections */}
      {result.subjectProjections.some((s) => s.addedClasses > 0) && (
        <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {result.subjectProjections
            .filter((s) => s.addedClasses > 0)
            .map((sub) => (
              <div
                key={`${sub.code}-${sub.subjectId}`}
                className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-800"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: sub.color }}
                    />
                    <span className="truncate font-bold text-slate-900 dark:text-white">
                      {sub.code}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    +{sub.addedClasses}{' '}
                    {mode === 'absent' ? 'missed' : 'attended'}
                  </p>
                </div>

                <div className="text-right">
                  <p className="font-semibold text-slate-800 dark:text-slate-200">
                    {sub.currentPct === null
                      ? '—'
                      : `${sub.currentPct.toFixed(1)}%`}{' '}
                    &rarr;{' '}
                    <span
                      className={cn(
                        sub.projectedZone === ATTENDANCE_ZONE.SAFE
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : sub.projectedZone === ATTENDANCE_ZONE.WARNING
                            ? 'text-amber-600 dark:text-amber-400'
                            : sub.projectedZone === ATTENDANCE_ZONE.DANGER
                              ? 'text-rose-600 dark:text-rose-400'
                              : '',
                      )}
                    >
                      {sub.projectedPct === null
                        ? '—'
                        : `${sub.projectedPct.toFixed(1)}%`}
                    </span>
                  </p>
                </div>
              </div>
            ))}
        </div>
      )}
    </section>
  );
}
