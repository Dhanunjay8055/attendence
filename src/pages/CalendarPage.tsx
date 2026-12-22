import { Calendar, CalendarDays } from 'lucide-react';
import { useMemo, useState } from 'react';
import { MonthCalendarView } from '../components/calendar/MonthCalendarView';
import { YearOverviewGrid } from '../components/calendar/YearOverviewGrid';
import { ACADEMIC_MONTHS } from '../data/academicYear';
import { useAttendanceStore } from '../hooks/useAttendanceStore';
import { computeAnalytics } from '../utils/attendanceEngine';
import { cn } from '../utils/cn';
import { getTodayLocalDateStr, isWithinAcademicYear } from '../utils/dateUtils';

export function CalendarPage() {
  const { state, selectedDrawerDate, openDayDrawer } = useAttendanceStore();
  const [viewMode, setViewMode] = useState<'year' | 'month'>('year');

  const initialMonthIdx = useMemo(() => {
    const today = getTodayLocalDateStr();
    if (isWithinAcademicYear(today)) {
      const idx = ACADEMIC_MONTHS.findIndex((m) => m.key === today.slice(0, 7));
      if (idx >= 0) {
        return idx;
      }
    }
    return 0;
  }, []);

  const [monthIndex, setMonthIndex] = useState(initialMonthIdx);

  const fullYearAnalytics = useMemo(
    () => computeAnalytics(state, 'full_year'),
    [state],
  );

  const jumpToSemesterStart = (startDate: string) => {
    const idx = ACADEMIC_MONTHS.findIndex(
      (m) => m.key === startDate.slice(0, 7),
    );
    if (idx >= 0) {
      setMonthIndex(idx);
      setViewMode('month');
    }
  };

  return (
    <div className="space-y-4">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white sm:text-xl">
            365-Day Academic Calendar
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Click any date from Tue Dec 1, 2026 to Tue Nov 30, 2027 to mark
            attendance or overrides.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <button
            type="button"
            onClick={() => setViewMode('year')}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition',
              viewMode === 'year'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white',
            )}
          >
            <CalendarDays className="h-3.5 w-3.5" />
            Full Year (365d)
          </button>
          <button
            type="button"
            onClick={() => setViewMode('month')}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition',
              viewMode === 'month'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white',
            )}
          >
            <Calendar className="h-3.5 w-3.5" />
            Month View
          </button>
        </div>
      </div>

      {/* Legend & Semester Boundary Markers */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-xs shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-300">
            <span className="flex h-4 w-4 items-center justify-center rounded bg-emerald-500 text-[9px] font-bold text-white">
              P
            </span>
            All Present
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-300">
            <span className="flex h-4 w-4 items-center justify-center rounded bg-amber-400 text-[9px] font-bold text-slate-950">
              M
            </span>
            Mixed / Partial
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-300">
            <span className="flex h-4 w-4 items-center justify-center rounded bg-rose-500 text-[9px] font-bold text-white">
              A
            </span>
            All Absent
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-300">
            <span className="flex h-4 w-4 items-center justify-center rounded bg-slate-200 text-[9px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              H
            </span>
            Holiday / Sun
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-300">
            <span className="flex h-4 w-4 items-center justify-center rounded border border-slate-300 bg-white text-[9px] font-bold text-slate-500 dark:border-slate-700 dark:bg-slate-900">
              &middot;
            </span>
            Unmarked
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {state.semesters.map((sem) => (
            <button
              key={sem.id}
              type="button"
              onClick={() => jumpToSemesterStart(sem.startDate)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-900 dark:bg-indigo-950/60 dark:text-indigo-300"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-indigo-600 dark:bg-indigo-300" />
              {sem.name} ({sem.startDate} &rarr; {sem.endDate})
            </button>
          ))}
        </div>
      </div>

      {viewMode === 'year' ? (
        <YearOverviewGrid
          resolvedDays={fullYearAnalytics.resolvedDays}
          onSelectDate={openDayDrawer}
          selectedDate={selectedDrawerDate}
        />
      ) : (
        <MonthCalendarView
          monthIndex={monthIndex}
          onChangeMonthIndex={setMonthIndex}
          resolvedDays={fullYearAnalytics.resolvedDays}
          onSelectDate={openDayDrawer}
          selectedDate={selectedDrawerDate}
        />
      )}
    </div>
  );
}
