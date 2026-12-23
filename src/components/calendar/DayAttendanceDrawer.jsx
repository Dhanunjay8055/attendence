import {
  Ban,
  Briefcase,
  CalendarOff,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Eraser,
  Plus,
  RefreshCw,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  ACADEMIC_END_DATE,
  ACADEMIC_START_DATE,
  ATTENDANCE_STATUS,
  SUBJECT_CATEGORIES,
} from '../../constants/attendance';
import { useAttendanceStore } from '../../hooks/useAttendanceStore';
import { useDrawerKeyboardShortcuts } from '../../hooks/useKeyboardShortcuts';
import { cn } from '../../utils/cn';
import { addDays, formatDisplayDate } from '../../utils/dateUtils';
import { resolveDay } from '../../utils/scheduleResolver';
import { StatusBadge } from '../common/StatusBadge';

const STATUS_BUTTONS = [
  {
    status: ATTENDANCE_STATUS.PRESENT,
    short: 'P',
    label: 'Present',
    activeClass:
      'border-emerald-500 bg-emerald-500 text-white shadow-sm dark:border-emerald-500 dark:bg-emerald-600',
  },
  {
    status: ATTENDANCE_STATUS.ABSENT,
    short: 'A',
    label: 'Absent',
    activeClass:
      'border-rose-500 bg-rose-500 text-white shadow-sm dark:border-rose-500 dark:bg-rose-600',
  },
  {
    status: ATTENDANCE_STATUS.CANCELLED,
    short: 'C',
    label: 'Cancelled',
    activeClass:
      'border-slate-500 bg-slate-600 text-white shadow-sm dark:border-slate-500 dark:bg-slate-600',
  },
  {
    status: ATTENDANCE_STATUS.OD,
    short: 'OD',
    label: 'Duty Leave',
    activeClass:
      'border-blue-500 bg-blue-600 text-white shadow-sm dark:border-blue-500 dark:bg-blue-600',
  },
];

export function DayAttendanceDrawer() {
  const {
    state,
    selectedDrawerDate,
    openDayDrawer,
    closeDayDrawer,
    setBlockStatus,
    markAllDay,
    toggleDayHoliday,
    clearDayAttendance,
    setDayNote,
    setPeriodOverride,
    addExtraClass,
    updateExtraClassStatus,
    removeExtraClass,
  } = useAttendanceStore();

  const [expandedBlocks, setExpandedBlocks] = useState({});
  const [substitutingPeriod, setSubstitutingPeriod] = useState(null);
  const [subSubjectId, setSubSubjectId] = useState('');
  const [subCustomCode, setSubCustomCode] = useState('');
  const [subRoom, setSubRoom] = useState('');

  const [showAddExtra, setShowAddExtra] = useState(false);
  const [extraSubjectId, setExtraSubjectId] = useState('');
  const [extraCustomCode, setExtraCustomCode] = useState('');
  const [extraCustomName, setExtraCustomName] = useState('');
  const [extraCategory, setExtraCategory] = useState('Theory');
  const [extraLabel, setExtraLabel] = useState('Extra');
  const [extraTimeRange, setExtraTimeRange] = useState('04:10 PM – 05:00 PM');
  const [extraSpan, setExtraSpan] = useState(1);

  const [holidayReasonInput, setHolidayReasonInput] = useState('');

  useEffect(() => {
    setSubstitutingPeriod(null);
    setShowAddExtra(false);
    setExpandedBlocks({});
    setHolidayReasonInput('');
  }, [selectedDrawerDate]);

  const canGoPrev =
    selectedDrawerDate !== null && selectedDrawerDate > ACADEMIC_START_DATE;
  const canGoNext =
    selectedDrawerDate !== null && selectedDrawerDate < ACADEMIC_END_DATE;

  const handlePrevDay = () => {
    if (selectedDrawerDate && canGoPrev) {
      openDayDrawer(addDays(selectedDrawerDate, -1));
    }
  };

  const handleNextDay = () => {
    if (selectedDrawerDate && canGoNext) {
      openDayDrawer(addDays(selectedDrawerDate, 1));
    }
  };

  useDrawerKeyboardShortcuts({
    enabled: selectedDrawerDate !== null,
    onPrevDay: handlePrevDay,
    onNextDay: handleNextDay,
    onMarkAllPresent: () => {
      if (selectedDrawerDate) {
        markAllDay(selectedDrawerDate, ATTENDANCE_STATUS.PRESENT);
      }
    },
    onMarkAllAbsent: () => {
      if (selectedDrawerDate) {
        markAllDay(selectedDrawerDate, ATTENDANCE_STATUS.ABSENT);
      }
    },
    onEscape: closeDayDrawer,
  });

  if (!selectedDrawerDate) {
    return null;
  }

  const resolved = resolveDay({
    date: selectedDrawerDate,
    semesters: state.semesters,
    periodTimings: state.periodTimings,
    holidays: state.holidays,
    dayRecords: state.dayRecords,
    countingMode: state.settings.countingMode,
    odRule: state.settings.odRule,
    preferredSemesterId: state.settings.activeSemesterId,
  });

  const semesterSubjects = resolved.semester?.subjects ?? [];
  const allKnownSubjects =
    semesterSubjects.length > 0
      ? semesterSubjects
      : state.semesters.flatMap((s) => s.subjects);

  const openSubstituteForm = (block, targetPeriod) => {
    setSubstitutingPeriod(targetPeriod);
    setSubSubjectId(block.subjectId ?? '');
    setSubCustomCode('');
    setSubRoom(block.room ?? '');
  };

  const handleSaveSubstitute = (period) => {
    if (subSubjectId === '__custom__') {
      if (!subCustomCode.trim()) {
        return;
      }
      setPeriodOverride(selectedDrawerDate, period, {
        customCode: subCustomCode.trim().toUpperCase(),
        customName: subCustomCode.trim(),
        room: subRoom.trim() || undefined,
      });
    } else if (subSubjectId) {
      setPeriodOverride(selectedDrawerDate, period, {
        subjectId: subSubjectId,
        room: subRoom.trim() || undefined,
      });
    }
    setSubstitutingPeriod(null);
  };

  const handleAddExtraSubmit = (e) => {
    e.preventDefault();
    const chosen = allKnownSubjects.find((s) => s.id === extraSubjectId);
    const subjectCode = chosen
      ? chosen.code
      : extraCustomCode.trim().toUpperCase() || 'EXTRA';
    const subjectName = chosen
      ? chosen.name
      : extraCustomName.trim() || subjectCode;
    const category = chosen ? chosen.category : extraCategory;
    const color = chosen ? chosen.color : '#6366f1';
    const trackInStats = chosen ? chosen.trackInStats : true;

    addExtraClass(selectedDrawerDate, {
      label: extraLabel.trim() || 'Extra',
      timeRange: extraTimeRange.trim() || 'Extra Session',
      subjectId: chosen?.id,
      subjectCode,
      subjectName,
      category,
      color,
      span: Math.max(1, Math.min(4, extraSpan)),
      status: ATTENDANCE_STATUS.PRESENT,
      trackInStats,
    });
    setExtraCustomCode('');
    setExtraCustomName('');
    setShowAddExtra(false);
  };

  return (
    <div
      className="no-print fixed inset-0 z-40 flex justify-end bg-slate-950/50 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={`Attendance for ${formatDisplayDate(selectedDrawerDate)}`}
    >
      <button
        type="button"
        aria-label="Close day drawer"
        onClick={closeDayDrawer}
        className="hidden flex-1 cursor-default sm:block"
      />

      <div className="flex h-full w-full flex-col border-l border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900 sm:max-w-lg">
        {/* Drawer Header */}
        <div className="flex items-start justify-between gap-2 border-b border-slate-200 px-4 py-3.5 dark:border-slate-800 sm:px-5">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={!canGoPrev}
                onClick={handlePrevDay}
                aria-label="Previous day"
                className="rounded-lg border border-slate-200 p-1 text-slate-600 hover:bg-slate-100 disabled:opacity-35 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <h2 className="truncate text-base font-bold text-slate-900 dark:text-white">
                {formatDisplayDate(selectedDrawerDate)}
              </h2>
              <button
                type="button"
                disabled={!canGoNext}
                onClick={handleNextDay}
                aria-label="Next day"
                className="rounded-lg border border-slate-200 p-1 text-slate-600 hover:bg-slate-100 disabled:opacity-35 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs">
              {resolved.semester ? (
                <span className="rounded-md bg-indigo-50 px-2 py-0.5 font-semibold text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300">
                  {resolved.semester.name} &middot; {resolved.semester.activeBatch}
                </span>
              ) : (
                <span className="rounded-md bg-slate-100 px-2 py-0.5 font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  Semester Break / No Active Timetable
                </span>
              )}
              {resolved.summary.conductedUnits > 0 && (
                <span className="font-semibold text-slate-700 dark:text-slate-200">
                  &bull; {resolved.summary.attendedUnits}/
                  {resolved.summary.conductedUnits} (
                  {resolved.summary.percentage?.toFixed(0)}%)
                </span>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={closeDayDrawer}
            aria-label="Close drawer"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* One-Click Day Actions */}
        <div className="border-b border-slate-200 bg-slate-50/70 px-4 py-2.5 dark:border-slate-800 dark:bg-slate-900/50 sm:px-5">
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              disabled={
                resolved.isHoliday ||
                (resolved.blocks.length === 0 &&
                  resolved.extraClasses.length === 0)
              }
              onClick={() =>
                markAllDay(selectedDrawerDate, ATTENDANCE_STATUS.PRESENT)
              }
              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Check className="h-3.5 w-3.5" />
              Mark All Present
            </button>
            <button
              type="button"
              disabled={
                resolved.isHoliday ||
                (resolved.blocks.length === 0 &&
                  resolved.extraClasses.length === 0)
              }
              onClick={() =>
                markAllDay(selectedDrawerDate, ATTENDANCE_STATUS.ABSENT)
              }
              className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <X className="h-3.5 w-3.5" />
              Mark All Absent
            </button>
            <button
              type="button"
              onClick={() =>
                toggleDayHoliday(
                  selectedDrawerDate,
                  !resolved.isHoliday,
                  holidayReasonInput || undefined,
                )
              }
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <CalendarOff className="h-3.5 w-3.5" />
              {resolved.isHoliday ? 'Unmark Holiday' : 'Mark as Holiday'}
            </button>
            <button
              type="button"
              onClick={() => clearDayAttendance(selectedDrawerDate)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
            >
              <Eraser className="h-3.5 w-3.5" />
              Clear Day
            </button>
          </div>
          <p className="mt-1.5 text-[10px] text-slate-500 dark:text-slate-400">
            Shortcuts:{' '}
            <kbd className="rounded bg-slate-200 px-1 dark:bg-slate-800">
              &larr;
            </kbd>{' '}
            <kbd className="rounded bg-slate-200 px-1 dark:bg-slate-800">
              &rarr;
            </kbd>{' '}
            day &middot;{' '}
            <kbd className="rounded bg-slate-200 px-1 dark:bg-slate-800">
              Shift+P
            </kbd>{' '}
            all present &middot;{' '}
            <kbd className="rounded bg-slate-200 px-1 dark:bg-slate-800">
              Shift+A
            </kbd>{' '}
            all absent &middot;{' '}
            <kbd className="rounded bg-slate-200 px-1 dark:bg-slate-800">
              Esc
            </kbd>{' '}
            close
          </p>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4 sm:px-5">
          {resolved.isHoliday && (
            <div className="rounded-xl border border-slate-200 bg-slate-100/80 p-3.5 text-xs dark:border-slate-700 dark:bg-slate-800/70">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-100">
                  <CalendarOff className="h-4 w-4 text-slate-500" />
                  <span>{resolved.holidayReason ?? 'Holiday / Off'}</span>
                </div>
                {!resolved.isSunday && (
                  <button
                    type="button"
                    onClick={() => toggleDayHoliday(selectedDrawerDate, false)}
                    className="text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                  >
                    Hold Classes Anyway
                  </button>
                )}
              </div>
              {!resolved.isSunday && (
                <div className="mt-2 flex gap-2">
                  <input
                    type="text"
                    placeholder="Holiday reason (optional)"
                    value={holidayReasonInput}
                    onChange={(e) => setHolidayReasonInput(e.target.value)}
                    className="flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs dark:border-slate-700 dark:bg-slate-900"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      toggleDayHoliday(
                        selectedDrawerDate,
                        true,
                        holidayReasonInput,
                      )
                    }
                    className="rounded-lg bg-slate-800 px-2.5 py-1 text-xs font-medium text-white dark:bg-slate-700"
                  >
                    Save Reason
                  </button>
                </div>
              )}
            </div>
          )}

          {!resolved.isHoliday && resolved.blocks.length === 0 && (
            <div className="rounded-xl border border-dashed border-slate-300 p-5 text-center text-xs text-slate-500 dark:border-slate-700 dark:text-slate-400">
              No regular classes scheduled on this day. You can still add an
              extra or makeup class below.
            </div>
          )}

          {!resolved.isHoliday &&
            resolved.blocks.map((block) => {
              const isExpanded = Boolean(expandedBlocks[block.blockKey]);
              const isOverriddenAny = block.isOverridden;

              return (
                <div
                  key={block.blockKey}
                  className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm dark:border-slate-800 dark:bg-slate-900/90"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: block.color }}
                        />
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                          {block.periodLabel}
                        </span>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400">
                          {block.timeRange}
                        </span>
                        {block.batchTag && (
                          <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-bold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                            {block.batchTag}
                          </span>
                        )}
                        {block.room && (
                          <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                            {block.room}
                          </span>
                        )}
                        {isOverriddenAny && (
                          <span className="rounded bg-sky-50 px-1.5 py-0.5 text-[10px] font-semibold text-sky-700 dark:bg-sky-950/60 dark:text-sky-300">
                            Substituted
                          </span>
                        )}
                        {!block.trackInStats && (
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                            Not in %
                          </span>
                        )}
                      </div>

                      <div className="mt-1.5 flex flex-wrap items-baseline gap-2">
                        <span className="text-sm font-bold text-slate-900 dark:text-white">
                          {block.subjectCode}
                        </span>
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                          {block.subjectName}
                        </span>
                      </div>
                    </div>

                    <StatusBadge status={block.effectiveStatus} compact />
                  </div>

                  {/* Quick Status Pills */}
                  <div className="mt-3 flex flex-wrap items-center gap-1.5">
                    {STATUS_BUTTONS.map((btn) => {
                      const active = block.effectiveStatus === btn.status;
                      return (
                        <button
                          key={btn.status}
                          type="button"
                          onClick={() =>
                            setBlockStatus(
                              selectedDrawerDate,
                              block.periodNumbers,
                              btn.status,
                              {
                                subjectId: block.subjectId,
                                subjectCode: block.subjectCode,
                                subjectName: block.subjectName,
                                category: block.category,
                                color: block.color,
                              },
                            )
                          }
                          className={cn(
                            'inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold transition',
                            active
                              ? btn.activeClass
                              : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700',
                          )}
                        >
                          {btn.status === ATTENDANCE_STATUS.PRESENT && (
                            <Check className="h-3 w-3" />
                          )}
                          {btn.status === ATTENDANCE_STATUS.ABSENT && (
                            <X className="h-3 w-3" />
                          )}
                          {btn.status === ATTENDANCE_STATUS.CANCELLED && (
                            <Ban className="h-3 w-3" />
                          )}
                          {btn.status === ATTENDANCE_STATUS.OD && (
                            <Briefcase className="h-3 w-3" />
                          )}
                          <span>{btn.short}</span>
                        </button>
                      );
                    })}

                    {block.effectiveStatus !== ATTENDANCE_STATUS.UNMARKED && (
                      <button
                        type="button"
                        onClick={() =>
                          setBlockStatus(
                            selectedDrawerDate,
                            block.periodNumbers,
                            ATTENDANCE_STATUS.UNMARKED,
                            {
                              subjectId: block.subjectId,
                              subjectCode: block.subjectCode,
                              subjectName: block.subjectName,
                              category: block.category,
                              color: block.color,
                            },
                          )
                        }
                        className="rounded-lg border border-slate-200 px-2 py-1 text-[11px] font-medium text-slate-500 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800"
                      >
                        Reset
                      </button>
                    )}

                    <div className="ml-auto flex items-center gap-1">
                      {isOverriddenAny && (
                        <button
                          type="button"
                          onClick={() =>
                            setPeriodOverride(
                              selectedDrawerDate,
                              block.startPeriod,
                              null,
                            )
                          }
                          title="Revert period substitution"
                          className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-sky-50 px-2 py-1 text-[11px] font-medium text-sky-700 hover:bg-sky-100 dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-300"
                        >
                          <RotateCcw className="h-3 w-3" />
                          Revert
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          openSubstituteForm(block, block.startPeriod)
                        }
                        title="Substitute subject for this date only"
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                      >
                        <RefreshCw className="h-3 w-3" />
                        Sub
                      </button>
                    </div>
                  </div>

                  {/* Multi-period individual toggle */}
                  {block.span > 1 && (
                    <div className="mt-2.5 border-t border-slate-100 pt-2 dark:border-slate-800">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedBlocks((prev) => ({
                            ...prev,
                            [block.blockKey]: !isExpanded,
                          }))
                        }
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400"
                      >
                        {isExpanded ? (
                          <ChevronUp className="h-3.5 w-3.5" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5" />
                        )}
                        Mark individual periods ({block.span})
                      </button>

                      {isExpanded && (
                        <div className="mt-2 space-y-1.5">
                          {block.periodNumbers.map((pNum) => {
                            const pStatus =
                              block.periodStatuses[pNum] ??
                              ATTENDANCE_STATUS.UNMARKED;
                            return (
                              <div
                                key={`${block.blockKey}-sub-${pNum}`}
                                className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 px-2.5 py-1.5 dark:bg-slate-800/70"
                              >
                                <span className="font-mono text-xs font-semibold text-slate-700 dark:text-slate-200">
                                  P{pNum}
                                </span>
                                <div className="flex items-center gap-1">
                                  {STATUS_BUTTONS.map((btn) => (
                                    <button
                                      key={`${pNum}-${btn.status}`}
                                      type="button"
                                      onClick={() =>
                                        setBlockStatus(
                                          selectedDrawerDate,
                                          [pNum],
                                          btn.status,
                                          {
                                            subjectId: block.subjectId,
                                            subjectCode: block.subjectCode,
                                            subjectName: block.subjectName,
                                            category: block.category,
                                            color: block.color,
                                          },
                                        )
                                      }
                                      className={cn(
                                        'rounded border px-2 py-0.5 text-[11px] font-semibold',
                                        pStatus === btn.status
                                          ? btn.activeClass
                                          : 'border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300',
                                      )}
                                    >
                                      {btn.short}
                                    </button>
                                  ))}
                                  <button
                                    type="button"
                                    onClick={() =>
                                      openSubstituteForm(block, pNum)
                                    }
                                    className="ml-1 rounded border border-slate-200 px-1.5 py-0.5 text-[10px] text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300"
                                  >
                                    Sub
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Inline Substitute Editor */}
                  {substitutingPeriod !== null &&
                    block.periodNumbers.includes(substitutingPeriod) && (
                      <div className="mt-3 rounded-xl border border-indigo-200 bg-indigo-50/70 p-3 text-xs dark:border-indigo-800/70 dark:bg-indigo-950/30">
                        <p className="font-semibold text-indigo-900 dark:text-indigo-200">
                          Substitute P{substitutingPeriod} (this date only)
                        </p>
                        <div className="mt-2 space-y-2">
                          <select
                            value={subSubjectId}
                            onChange={(e) => setSubSubjectId(e.target.value)}
                            className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                          >
                            <option value="">Select subject...</option>
                            {allKnownSubjects.map((sub) => (
                              <option key={sub.id} value={sub.id}>
                                {sub.code} &mdash; {sub.name}
                              </option>
                            ))}
                            <option value="__custom__">
                              + Custom Subject Code
                            </option>
                          </select>

                          {subSubjectId === '__custom__' && (
                            <input
                              type="text"
                              placeholder="Custom subject code (e.g. SEMINAR)"
                              value={subCustomCode}
                              onChange={(e) => setSubCustomCode(e.target.value)}
                              className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                            />
                          )}

                          <input
                            type="text"
                            placeholder="Room override (optional)"
                            value={subRoom}
                            onChange={(e) => setSubRoom(e.target.value)}
                            className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                          />

                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setSubstitutingPeriod(null)}
                              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                handleSaveSubstitute(substitutingPeriod)
                              }
                              className="rounded-lg bg-indigo-600 px-3 py-1 text-xs font-semibold text-white hover:bg-indigo-700"
                            >
                              Apply Substitution
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                </div>
              );
            })}

          {/* Extra / Makeup Classes */}
          <div className="space-y-2.5 border-t border-slate-200 pt-3 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Extra / Makeup Classes ({resolved.extraClasses.length})
              </h3>
              <button
                type="button"
                onClick={() => setShowAddExtra((v) => !v)}
                className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 dark:bg-indigo-950/70 dark:text-indigo-300"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Extra Class
              </button>
            </div>

            {showAddExtra && (
              <form
                onSubmit={handleAddExtraSubmit}
                className="space-y-2.5 rounded-xl border border-indigo-200 bg-indigo-50/50 p-3 text-xs dark:border-indigo-800/60 dark:bg-indigo-950/20"
              >
                <div>
                  <label className="mb-1 block font-medium text-slate-700 dark:text-slate-300">
                    Subject
                  </label>
                  <select
                    value={extraSubjectId}
                    onChange={(e) => setExtraSubjectId(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                  >
                    <option value="">Custom Subject / Workshop</option>
                    {allKnownSubjects.map((sub) => (
                      <option key={sub.id} value={sub.id}>
                        {sub.code} &mdash; {sub.name}
                      </option>
                    ))}
                  </select>
                </div>

                {!extraSubjectId && (
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      required
                      placeholder="Code (e.g. EXTRA-ML)"
                      value={extraCustomCode}
                      onChange={(e) => setExtraCustomCode(e.target.value)}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                    />
                    <select
                      value={extraCategory}
                      onChange={(e) => setExtraCategory(e.target.value)}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                    >
                      {SUBJECT_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      placeholder="Full Name (optional)"
                      value={extraCustomName}
                      onChange={(e) => setExtraCustomName(e.target.value)}
                      className="col-span-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                    />
                  </div>
                )}

                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="text"
                    placeholder="Slot (e.g. P8)"
                    value={extraLabel}
                    onChange={(e) => setExtraLabel(e.target.value)}
                    className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                  />
                  <input
                    type="text"
                    placeholder="Time"
                    value={extraTimeRange}
                    onChange={(e) => setExtraTimeRange(e.target.value)}
                    className="col-span-2 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                  />
                </div>

                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
                    <span>Period span:</span>
                    <input
                      type="number"
                      min={1}
                      max={4}
                      value={extraSpan}
                      onChange={(e) =>
                        setExtraSpan(Number(e.target.value) || 1)
                      }
                      className="w-14 rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-900"
                    />
                  </label>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setShowAddExtra(false)}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="rounded-lg bg-indigo-600 px-3 py-1 text-xs font-semibold text-white hover:bg-indigo-700"
                    >
                      Add
                    </button>
                  </div>
                </div>
              </form>
            )}

            {resolved.extraClasses.map((extra) => (
              <div
                key={extra.id}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/40"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="rounded bg-indigo-100 px-1.5 py-0.5 text-[10px] font-bold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                        {extra.label} ({extra.span}p)
                      </span>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400">
                        {extra.timeRange}
                      </span>
                    </div>
                    <p className="mt-1 text-sm font-bold text-slate-900 dark:text-white">
                      {extra.subjectCode}{' '}
                      <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                        {extra.subjectName}
                      </span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      removeExtraClass(selectedDrawerDate, extra.id)
                    }
                    aria-label={`Remove extra class ${extra.subjectCode}`}
                    className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/60"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {STATUS_BUTTONS.map((btn) => (
                    <button
                      key={`${extra.id}-${btn.status}`}
                      type="button"
                      onClick={() =>
                        updateExtraClassStatus(
                          selectedDrawerDate,
                          extra.id,
                          btn.status,
                        )
                      }
                      className={cn(
                        'rounded-lg border px-2.5 py-1 text-xs font-semibold',
                        extra.status === btn.status
                          ? btn.activeClass
                          : 'border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300',
                      )}
                    >
                      {btn.short}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* Day Note */}
          <div className="border-t border-slate-200 pt-3 dark:border-slate-800">
            <label
              htmlFor="day-note-input"
              className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400"
            >
              Day Note (Optional)
            </label>
            <textarea
              id="day-note-input"
              rows={2}
              placeholder="e.g. Mid-1 Exam, Fever, Industrial Visit..."
              value={resolved.note}
              onChange={(e) => setDayNote(selectedDrawerDate, e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
