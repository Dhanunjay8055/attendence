import { CalendarCheck2, ChevronLeft, ChevronRight, FileText } from 'lucide-react';
import { ACADEMIC_MONTHS } from '../../data/academicYear';
import type { ResolvedDay } from '../../types/attendance';
import { cn } from '../../utils/cn';
import {
  formatDisplayDate,
  getTodayLocalDateStr,
  isWithinAcademicYear,
  WEEKDAY_SHORT,
} from '../../utils/dateUtils';

interface MonthCalendarViewProps {
  monthIndex: number;
  onChangeMonthIndex: (index: number) => void;
  resolvedDays: Map<string, ResolvedDay>;
  onSelectDate: (date: string) => void;
  selectedDate: string | null;
}

export function MonthCalendarView({
  monthIndex,
  onChangeMonthIndex,
  resolvedDays,
  onSelectDate,
  selectedDate,
}: MonthCalendarViewProps) {
  const month = ACADEMIC_MONTHS[monthIndex] ?? ACADEMIC_MONTHS[0];
  const todayStr = getTodayLocalDateStr();

  const blanks = Array.from(
    { length: month.startWeekday },
    (_unused, idx) => `${month.key}-mblank-${idx}`,
  );

  const handleJumpToToday = () => {
    const targetDate = isWithinAcademicYear(todayStr)
      ? todayStr
      : ACADEMIC_MONTHS[0].dates[0];
    const targetMonthKey = targetDate.slice(0, 7);
    const idx = ACADEMIC_MONTHS.findIndex((m) => m.key === targetMonthKey);
    if (idx >= 0) {
      onChangeMonthIndex(idx);
    }
    onSelectDate(targetDate);
  };

  return (
    <div className="space-y-4">
      {/* Month Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={monthIndex <= 0}
            onClick={() => onChangeMonthIndex(Math.max(0, monthIndex - 1))}
            aria-label="Previous month"
            className="rounded-xl border border-slate-200 p-2 text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <select
            value={monthIndex}
            onChange={(e) => onChangeMonthIndex(Number(e.target.value))}
            aria-label="Select month"
            className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm font-bold text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          >
            {ACADEMIC_MONTHS.map((m, idx) => (
              <option key={m.key} value={idx}>
                {m.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            disabled={monthIndex >= ACADEMIC_MONTHS.length - 1}
            onClick={() =>
              onChangeMonthIndex(
                Math.min(ACADEMIC_MONTHS.length - 1, monthIndex + 1),
              )
            }
            aria-label="Next month"
            className="rounded-xl border border-slate-200 p-2 text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={handleJumpToToday}
          className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700"
        >
          <CalendarCheck2 className="h-4 w-4" />
          <span>Jump to Today</span>
        </button>
      </div>

      {/* Month Grid */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-800/60">
          {WEEKDAY_SHORT.map((wd, idx) => (
            <div
              key={`${month.key}-header-${wd}`}
              className={cn(
                'py-2.5 text-center text-[11px] font-bold uppercase tracking-wider',
                idx === 0
                  ? 'text-rose-500 dark:text-rose-400'
                  : 'text-slate-500 dark:text-slate-400',
              )}
            >
              {wd}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7">
          {blanks.map((blankKey) => (
            <div
              key={blankKey}
              className="min-h-[68px] border-b border-r border-slate-100 bg-slate-50/40 dark:border-slate-800/70 dark:bg-slate-950/30 sm:min-h-[98px]"
            />
          ))}

          {month.dates.map((dateStr) => {
            const resolved = resolvedDays.get(dateStr);
            const dayNum = Number(dateStr.slice(8, 10));
            const visualStatus = resolved?.summary.visualStatus ?? 'unmarked';
            const isToday = dateStr === todayStr;
            const isSelected = dateStr === selectedDate;
            const isSemStart = resolved?.semester?.startDate === dateStr;
            const isSemEnd = resolved?.semester?.endDate === dateStr;

            const statusDotClass =
              visualStatus === 'present'
                ? 'bg-emerald-500'
                : visualStatus === 'mixed'
                  ? 'bg-amber-400'
                  : visualStatus === 'absent'
                    ? 'bg-rose-500'
                    : visualStatus === 'holiday'
                      ? 'bg-slate-400'
                      : 'bg-slate-200 dark:bg-slate-700';

            const badgeBg =
              visualStatus === 'present'
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/60'
                : visualStatus === 'mixed'
                  ? 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/60'
                  : visualStatus === 'absent'
                    ? 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800/60'
                    : 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700';

            return (
              <button
                key={dateStr}
                type="button"
                onClick={() => onSelectDate(dateStr)}
                aria-label={`${formatDisplayDate(dateStr)}, ${visualStatus}`}
                className={cn(
                  'group relative flex min-h-[68px] flex-col justify-between border-b border-r border-slate-100 p-1.5 text-left transition hover:bg-indigo-50/50 focus:z-10 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-indigo-500 dark:border-slate-800/70 dark:hover:bg-indigo-950/30 sm:min-h-[98px] sm:p-2',
                  resolved?.isHoliday &&
                    'bg-slate-50/70 dark:bg-slate-900/60',
                  isSelected && 'bg-indigo-50/80 dark:bg-indigo-950/40',
                )}
              >
                <div className="flex w-full items-start justify-between gap-1">
                  <span
                    className={cn(
                      'inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold',
                      isToday
                        ? 'bg-indigo-600 text-white'
                        : resolved?.isSunday
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-slate-800 dark:text-slate-200',
                    )}
                  >
                    {dayNum}
                  </span>

                  <div className="flex items-center gap-1">
                    {resolved?.note ? (
                      <FileText
                        className="h-3 w-3 text-indigo-500"
                        aria-label="Has day note"
                      />
                    ) : null}
                    <span
                      className={cn('h-2 w-2 rounded-full', statusDotClass)}
                    />
                  </div>
                </div>

                {/* Boundary tag */}
                {(isSemStart || isSemEnd) && (
                  <span className="hidden truncate rounded bg-indigo-100 px-1 py-0.5 text-[9px] font-bold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 sm:inline-block">
                    {isSemStart ? 'Sem Start' : 'Sem End'}
                  </span>
                )}

                {/* Day Ratio / Holiday info */}
                <div className="mt-1 w-full">
                  {resolved && resolved.summary.conductedUnits > 0 ? (
                    <div className="flex flex-wrap items-center justify-between gap-1">
                      <span
                        className={cn(
                          'inline-block rounded-md border px-1 py-0.5 text-[10px] font-bold leading-none',
                          badgeBg,
                        )}
                      >
                        {resolved.summary.attendedUnits}/
                        {resolved.summary.conductedUnits}
                      </span>
                      <span className="hidden text-[10px] font-semibold text-slate-500 dark:text-slate-400 sm:inline">
                        {resolved.summary.percentage?.toFixed(0)}%
                      </span>
                    </div>
                  ) : resolved?.isHoliday ? (
                    <p className="truncate text-[10px] font-medium text-slate-500 dark:text-slate-400">
                      {resolved.isSunday
                        ? 'Sun'
                        : resolved.holidayReason ?? 'Holiday'}
                    </p>
                  ) : resolved?.semester === null ? (
                    <p className="truncate text-[10px] text-slate-400 dark:text-slate-500">
                      Break
                    </p>
                  ) : (
                    <p className="truncate text-[10px] text-slate-400 dark:text-slate-500">
                      {resolved?.blocks.length ?? 0} cls
                    </p>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
