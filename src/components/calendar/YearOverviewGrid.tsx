import { useState } from 'react';
import { ACADEMIC_MONTHS } from '../../data/academicYear';
import type { ResolvedDay } from '../../types/attendance';
import { cn } from '../../utils/cn';
import { formatDisplayDate, getTodayLocalDateStr } from '../../utils/dateUtils';

const WEEKDAY_HEADERS = [
  { id: 'sun', label: 'S', isSunday: true },
  { id: 'mon', label: 'M', isSunday: false },
  { id: 'tue', label: 'T', isSunday: false },
  { id: 'wed', label: 'W', isSunday: false },
  { id: 'thu', label: 'T', isSunday: false },
  { id: 'fri', label: 'F', isSunday: false },
  { id: 'sat', label: 'S', isSunday: false },
] as const;

interface YearOverviewGridProps {
  resolvedDays: Map<string, ResolvedDay>;
  onSelectDate: (date: string) => void;
  selectedDate: string | null;
}

const CELL_STYLES: Record<
  ResolvedDay['summary']['visualStatus'],
  { bg: string; glyph: string; label: string }
> = {
  present: {
    bg: 'bg-emerald-500 text-white border-emerald-600/30 dark:bg-emerald-600 dark:border-emerald-400/30',
    glyph: 'P',
    label: 'All Present',
  },
  mixed: {
    bg: 'bg-amber-400 text-slate-950 border-amber-500/40 dark:bg-amber-500 dark:text-slate-950',
    glyph: 'M',
    label: 'Partial / Mixed',
  },
  absent: {
    bg: 'bg-rose-500 text-white border-rose-600/30 dark:bg-rose-600',
    glyph: 'A',
    label: 'All Absent',
  },
  holiday: {
    bg: 'bg-slate-200/80 text-slate-500 border-slate-300/60 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700',
    glyph: 'H',
    label: 'Holiday / Off',
  },
  unmarked: {
    bg: 'bg-white text-slate-700 border-slate-200 hover:border-indigo-400 dark:bg-slate-900 dark:text-slate-300 dark:border-slate-700 dark:hover:border-indigo-500',
    glyph: '·',
    label: 'Unmarked',
  },
};

export function YearOverviewGrid({
  resolvedDays,
  onSelectDate,
  selectedDate,
}: YearOverviewGridProps) {
  const todayStr = getTodayLocalDateStr();
  const [hoveredDate, setHoveredDate] = useState<string | null>(null);

  const hoveredDay = hoveredDate ? resolvedDays.get(hoveredDate) : undefined;

  return (
    <div className="space-y-4">
      {/* Sticky live inspection banner so mobile & desktop always have accessible tooltip detail */}
      <div className="flex min-h-[46px] flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs shadow-sm dark:border-slate-800 dark:bg-slate-900">
        {hoveredDay ? (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-bold text-slate-900 dark:text-white">
                {formatDisplayDate(hoveredDay.date)}
              </span>
              <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                {hoveredDay.semester?.name ?? 'Semester Break'}
              </span>
              {hoveredDay.isHoliday && hoveredDay.holidayReason ? (
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  &bull; {hoveredDay.holidayReason}
                </span>
              ) : null}
            </div>
            <div className="font-semibold text-slate-700 dark:text-slate-200">
              {hoveredDay.summary.conductedUnits > 0 ? (
                <span>
                  {hoveredDay.summary.attendedUnits}/
                  {hoveredDay.summary.conductedUnits} attended (
                  {hoveredDay.summary.percentage?.toFixed(1)}%)
                </span>
              ) : hoveredDay.isHoliday ? (
                <span className="text-slate-500 dark:text-slate-400">
                  Off / Holiday
                </span>
              ) : (
                <span className="text-slate-500 dark:text-slate-400">
                  Unmarked ({hoveredDay.blocks.length} scheduled)
                </span>
              )}
            </div>
          </>
        ) : (
          <div className="flex w-full flex-wrap items-center justify-between gap-2 text-slate-500 dark:text-slate-400">
            <span>
              Hover any date cell to inspect attendance ratio; click to mark or
              edit.
            </span>
            <span className="font-medium text-slate-700 dark:text-slate-300">
              365 Days: Tue Dec 1, 2026 &ndash; Tue Nov 30, 2027
            </span>
          </div>
        )}
      </div>

      {/* 12-Month Grid */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {ACADEMIC_MONTHS.map((month) => {
          const firstResolved = resolvedDays.get(month.dates[0]);
          const lastResolved = resolvedDays.get(
            month.dates[month.dates.length - 1],
          );
          const semBadge =
            firstResolved?.semester?.name ??
            lastResolved?.semester?.name ??
            'Semester Break';

          const blanks = Array.from(
            { length: month.startWeekday },
            (_unused, idx) => `${month.key}-blank-${idx}`,
          );

          return (
            <section
              key={month.key}
              className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="mb-2.5 flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {month.label}
                </h3>
                <span className="max-w-[130px] truncate rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  {semBadge}
                </span>
              </div>

              <div className="mb-1.5 grid grid-cols-7 gap-1 text-center">
                {WEEKDAY_HEADERS.map((wd) => (
                  <span
                    key={`${month.key}-${wd.id}`}
                    className={cn(
                      'text-[10px] font-semibold',
                      wd.isSunday
                        ? 'text-rose-500 dark:text-rose-400'
                        : 'text-slate-400 dark:text-slate-500',
                    )}
                  >
                    {wd.label}
                  </span>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-1">
                {blanks.map((blankKey) => (
                  <div key={blankKey} className="aspect-square" />
                ))}

                {month.dates.map((dateStr) => {
                  const resolved = resolvedDays.get(dateStr);
                  const dayNum = Number(dateStr.slice(8, 10));
                  const visualStatus =
                    resolved?.summary.visualStatus ?? 'unmarked';
                  const style = CELL_STYLES[visualStatus];
                  const isToday = dateStr === todayStr;
                  const isSelected = dateStr === selectedDate;
                  const isSemStart =
                    resolved?.semester?.startDate === dateStr;
                  const isSemEnd = resolved?.semester?.endDate === dateStr;

                  const ratioText =
                    resolved && resolved.summary.conductedUnits > 0
                      ? `${resolved.summary.attendedUnits}/${resolved.summary.conductedUnits} (${resolved.summary.percentage?.toFixed(0)}%)`
                      : resolved?.isHoliday
                        ? resolved.holidayReason ?? 'Holiday'
                        : 'Unmarked';

                  const tooltipText = `${formatDisplayDate(dateStr)} · ${resolved?.semester?.name ?? 'Semester Break'} · ${ratioText}`;

                  return (
                    <button
                      key={dateStr}
                      type="button"
                      onClick={() => onSelectDate(dateStr)}
                      onMouseEnter={() => setHoveredDate(dateStr)}
                      onFocus={() => setHoveredDate(dateStr)}
                      title={tooltipText}
                      aria-label={tooltipText}
                      className={cn(
                        'relative flex aspect-square flex-col items-center justify-center rounded-lg border text-[11px] font-semibold transition focus:outline-none focus:ring-2 focus:ring-indigo-500',
                        style.bg,
                        isToday &&
                          'ring-2 ring-indigo-600 ring-offset-1 dark:ring-indigo-400 dark:ring-offset-slate-900',
                        isSelected && 'scale-105 ring-2 ring-slate-900 dark:ring-white',
                      )}
                    >
                      <span className="leading-none">{dayNum}</span>
                      <span className="mt-0.5 text-[8px] font-bold leading-none opacity-80">
                        {style.glyph}
                      </span>
                      {(isSemStart || isSemEnd) && (
                        <span
                          className="absolute right-0.5 top-0.5 h-1.5 w-1.5 rounded-full bg-indigo-600 dark:bg-indigo-300"
                          title={
                            isSemStart ? 'Semester Start' : 'Semester End'
                          }
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
