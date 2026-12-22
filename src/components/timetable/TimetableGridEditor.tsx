import { ArrowLeftRight, Pencil, Plus, Trash2, X } from 'lucide-react';
import { Fragment, useMemo, useState, type ReactNode } from 'react';
import { useAttendanceStore } from '../../hooks/useAttendanceStore';
import type {
  DayOfWeek,
  PeriodNumber,
  Semester,
  Subject,
  TimetableEntry,
} from '../../types/attendance';
import { cn } from '../../utils/cn';

const DAYS: Array<{ day: DayOfWeek; short: string; label: string }> = [
  { day: 1, short: 'MON', label: 'Monday' },
  { day: 2, short: 'TUE', label: 'Tuesday' },
  { day: 3, short: 'WED', label: 'Wednesday' },
  { day: 4, short: 'THU', label: 'Thursday' },
  { day: 5, short: 'FRI', label: 'Friday' },
  { day: 6, short: 'SAT', label: 'Saturday' },
];

const PERIOD_NUMBERS: PeriodNumber[] = [1, 2, 3, 4, 5, 6, 7, 8];

interface TimetableGridEditorProps {
  semester: Semester;
}

interface SlotEditorDraft {
  entryId: string | null;
  dayOfWeek: DayOfWeek;
  startPeriod: PeriodNumber;
  periodSpan: number;
  mode: 'shared' | 'split' | 'single_batch';
  batchScope: 'B1' | 'B2';
  subjectId: string;
  b1SubjectId: string;
  b2SubjectId: string;
  room: string;
  b1Room: string;
  b2Room: string;
}

export function TimetableGridEditor({ semester }: TimetableGridEditorProps) {
  const {
    state,
    upsertTimetableEntry,
    deleteTimetableEntry,
    swapAllBatchSplits,
    swapSlotBatchSplit,
  } = useAttendanceStore();

  const [draft, setDraft] = useState<SlotEditorDraft | null>(null);

  const subjectMap = useMemo(() => {
    const map = new Map<string, Subject>();
    for (const sub of semester.subjects) {
      map.set(sub.id, sub);
    }
    return map;
  }, [semester.subjects]);

  const periodSlots = useMemo(
    () => state.periodTimings.filter((t) => t.kind === 'period'),
    [state.periodTimings],
  );
  const lunchSlot = useMemo(
    () => state.periodTimings.find((t) => t.kind === 'break'),
    [state.periodTimings],
  );

  const findEntryFor = (
    day: DayOfWeek,
    period: PeriodNumber,
    batch: 'B1' | 'B2',
  ): TimetableEntry | undefined => {
    return semester.weeklySchedule.find((entry) => {
      if (entry.dayOfWeek !== day) {
        return false;
      }
      const end = entry.startPeriod + entry.periodSpan - 1;
      if (period < entry.startPeriod || period > end) {
        return false;
      }
      if (entry.batchScope === 'B1' && batch !== 'B1') return false;
      if (entry.batchScope === 'B2' && batch !== 'B2') return false;
      return true;
    });
  };

  const openEditorForEntry = (
    dayOfWeek: DayOfWeek,
    period: PeriodNumber,
    entry?: TimetableEntry,
    preferredBatch?: 'B1' | 'B2',
  ) => {
    const defaultSubId = semester.subjects[0]?.id ?? '';
    if (!entry) {
      setDraft({
        entryId: null,
        dayOfWeek,
        startPeriod: period,
        periodSpan: 1,
        mode: preferredBatch ? 'single_batch' : 'shared',
        batchScope: preferredBatch ?? 'B1',
        subjectId: defaultSubId,
        b1SubjectId: defaultSubId,
        b2SubjectId: defaultSubId,
        room: '',
        b1Room: '',
        b2Room: '',
      });
      return;
    }

    if (entry.batchSplit) {
      setDraft({
        entryId: entry.id,
        dayOfWeek: entry.dayOfWeek,
        startPeriod: entry.startPeriod,
        periodSpan: entry.periodSpan,
        mode: 'split',
        batchScope: 'B1',
        subjectId: entry.batchSplit.B1 || defaultSubId,
        b1SubjectId: entry.batchSplit.B1 || defaultSubId,
        b2SubjectId: entry.batchSplit.B2 || defaultSubId,
        room: entry.room ?? '',
        b1Room: entry.batchRooms?.B1 ?? '',
        b2Room: entry.batchRooms?.B2 ?? '',
      });
      return;
    }

    if (entry.batchScope === 'B1' || entry.batchScope === 'B2') {
      setDraft({
        entryId: entry.id,
        dayOfWeek: entry.dayOfWeek,
        startPeriod: entry.startPeriod,
        periodSpan: entry.periodSpan,
        mode: 'single_batch',
        batchScope: entry.batchScope,
        subjectId: entry.subjectId ?? defaultSubId,
        b1SubjectId: entry.subjectId ?? defaultSubId,
        b2SubjectId: entry.subjectId ?? defaultSubId,
        room: entry.room ?? '',
        b1Room: '',
        b2Room: '',
      });
      return;
    }

    setDraft({
      entryId: entry.id,
      dayOfWeek: entry.dayOfWeek,
      startPeriod: entry.startPeriod,
      periodSpan: entry.periodSpan,
      mode: 'shared',
      batchScope: 'B1',
      subjectId: entry.subjectId ?? defaultSubId,
      b1SubjectId: entry.subjectId ?? defaultSubId,
      b2SubjectId: entry.subjectId ?? defaultSubId,
      room: entry.room ?? '',
      b1Room: '',
      b2Room: '',
    });
  };

  const handleSaveDraft = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft) {
      return;
    }
    const maxSpan = 9 - draft.startPeriod;
    const clampedSpan = Math.max(1, Math.min(maxSpan, draft.periodSpan));
    const entryId =
      draft.entryId ?? `tt-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

    // Remove conflicting entries if overwriting same day/period/batch
    const endP = draft.startPeriod + clampedSpan - 1;
    for (const existing of semester.weeklySchedule) {
      if (existing.id === entryId || existing.dayOfWeek !== draft.dayOfWeek) {
        continue;
      }
      const exEnd = existing.startPeriod + existing.periodSpan - 1;
      const overlaps =
        existing.startPeriod <= endP && exEnd >= draft.startPeriod;
      if (!overlaps) {
        continue;
      }
      const sameBatchConflict =
        draft.mode === 'shared' ||
        draft.mode === 'split' ||
        existing.batchScope === 'ALL' ||
        existing.batchScope === undefined ||
        existing.batchScope === draft.batchScope;
      if (sameBatchConflict) {
        deleteTimetableEntry(semester.id, existing.id);
      }
    }

    if (draft.mode === 'split') {
      upsertTimetableEntry(semester.id, {
        id: entryId,
        dayOfWeek: draft.dayOfWeek,
        startPeriod: draft.startPeriod,
        periodSpan: clampedSpan,
        batchScope: 'ALL',
        batchSplit: {
          B1: draft.b1SubjectId,
          B2: draft.b2SubjectId,
        },
        batchRooms:
          draft.b1Room.trim() || draft.b2Room.trim()
            ? {
                B1: draft.b1Room.trim() || undefined,
                B2: draft.b2Room.trim() || undefined,
              }
            : undefined,
      });
    } else if (draft.mode === 'single_batch') {
      upsertTimetableEntry(semester.id, {
        id: entryId,
        dayOfWeek: draft.dayOfWeek,
        startPeriod: draft.startPeriod,
        periodSpan: clampedSpan,
        batchScope: draft.batchScope,
        subjectId: draft.subjectId,
        room: draft.room.trim() || undefined,
      });
    } else {
      upsertTimetableEntry(semester.id, {
        id: entryId,
        dayOfWeek: draft.dayOfWeek,
        startPeriod: draft.startPeriod,
        periodSpan: clampedSpan,
        batchScope: 'ALL',
        subjectId: draft.subjectId,
        room: draft.room.trim() || undefined,
      });
    }

    setDraft(null);
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            Weekly Timetable Grid (Mon&ndash;Sat)
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Split slots show Top = <strong>B1</strong>, Bottom ={' '}
            <strong>B2</strong>. Click any cell to edit subjects, rooms, spans
            (e.g., extend CC LAB 1 to P8), or swap batches.
          </p>
        </div>

        <button
          type="button"
          onClick={() => swapAllBatchSplits(semester.id)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
        >
          <ArrowLeftRight className="h-3.5 w-3.5 text-indigo-500" />
          Swap All B1 &harr; B2
        </button>
      </div>

      {/* Horizontal scroll container so 375px viewports never overflow page width */}
      <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
        <table className="w-full min-w-[920px] border-collapse text-center text-xs">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-100/80 dark:border-slate-800 dark:bg-slate-800/70">
              <th className="w-20 border-r border-slate-200 px-2 py-2.5 text-left font-bold text-slate-700 dark:border-slate-800 dark:text-slate-200">
                Day
              </th>
              {periodSlots.slice(0, 3).map((pt) => (
                <th
                  key={pt.id}
                  className="border-r border-slate-200 px-2 py-2 dark:border-slate-800"
                >
                  <div className="font-bold text-slate-900 dark:text-white">
                    {pt.label}
                  </div>
                  <div className="text-[10px] font-normal text-slate-500 dark:text-slate-400">
                    {pt.startTime}–{pt.endTime}
                  </div>
                </th>
              ))}
              <th className="w-14 border-r border-slate-200 bg-amber-50/80 px-1 py-2 dark:border-slate-800 dark:bg-amber-950/30">
                <div className="font-bold text-amber-800 dark:text-amber-300">
                  {lunchSlot?.label ?? 'LUNCH'}
                </div>
                <div className="text-[9px] font-normal text-amber-700 dark:text-amber-400">
                  {lunchSlot
                    ? `${lunchSlot.startTime}–${lunchSlot.endTime}`
                    : '11:50–12:45'}
                </div>
              </th>
              {periodSlots.slice(3).map((pt) => (
                <th
                  key={pt.id}
                  className="border-r border-slate-200 px-2 py-2 last:border-r-0 dark:border-slate-800"
                >
                  <div className="font-bold text-slate-900 dark:text-white">
                    {pt.label}
                  </div>
                  <div className="text-[10px] font-normal text-slate-500 dark:text-slate-400">
                    {pt.startTime}–{pt.endTime}
                  </div>
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {DAYS.map((dayInfo, dayIdx) => {
              const coveredB1 = new Set<PeriodNumber>();
              const coveredB2 = new Set<PeriodNumber>();

              const rowB1Cells: ReactNode[] = [];
              const rowB2Cells: ReactNode[] = [];

              const renderPeriodCell = (
                p: PeriodNumber,
                entry: TimetableEntry | undefined,
                rowBatch: 'B1' | 'B2',
                rowSpan: number,
                colSpan: number,
                batchLabel?: 'B1' | 'B2',
              ) => {
                if (!entry) {
                  return (
                    <td
                      key={`d${dayInfo.day}-p${p}-${rowBatch}`}
                      rowSpan={rowSpan}
                      colSpan={colSpan}
                      className="border-b border-r border-slate-200 p-1 align-middle dark:border-slate-800"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          openEditorForEntry(
                            dayInfo.day,
                            p,
                            undefined,
                            batchLabel,
                          )
                        }
                        className="flex h-full min-h-[42px] w-full items-center justify-center rounded-lg border border-dashed border-transparent text-[11px] text-slate-400 hover:border-indigo-300 hover:bg-indigo-50/40 hover:text-indigo-600 dark:hover:bg-indigo-950/30"
                      >
                        <Plus className="mr-0.5 h-3 w-3" />
                        {batchLabel ? `${batchLabel} Free` : 'Empty'}
                      </button>
                    </td>
                  );
                }

                const subId = entry.batchSplit
                  ? entry.batchSplit[rowBatch]
                  : entry.subjectId;
                const sub = subId ? subjectMap.get(subId) : undefined;
                const room = entry.batchSplit
                  ? entry.batchRooms?.[rowBatch] ?? entry.room ?? sub?.room
                  : entry.room ?? sub?.room;
                const isSplit = Boolean(
                  entry.batchSplit ||
                    entry.batchScope === 'B1' ||
                    entry.batchScope === 'B2',
                );

                return (
                  <td
                    key={`d${dayInfo.day}-p${p}-${rowBatch}-${entry.id}`}
                    rowSpan={rowSpan}
                    colSpan={colSpan}
                    className="border-b border-r border-slate-200 p-1 align-middle dark:border-slate-800"
                  >
                    <div
                      className={cn(
                        'group relative flex h-full min-h-[42px] flex-col items-center justify-center rounded-lg px-1.5 py-1.5 transition hover:ring-2 hover:ring-indigo-400',
                        rowSpan === 2
                          ? 'bg-slate-50 dark:bg-slate-800/70'
                          : rowBatch === 'B1'
                            ? 'bg-indigo-50/70 dark:bg-indigo-950/40'
                            : 'bg-teal-50/70 dark:bg-teal-950/40',
                      )}
                      style={{
                        borderLeft: sub
                          ? `3px solid ${sub.color}`
                          : '3px solid #64748b',
                      }}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          openEditorForEntry(dayInfo.day, p, entry)
                        }
                        className="flex w-full flex-col items-center text-center focus:outline-none"
                      >
                        <div className="flex flex-wrap items-center justify-center gap-1">
                          {batchLabel && (
                            <span
                              className={cn(
                                'rounded px-1 text-[9px] font-bold',
                                batchLabel === 'B1'
                                  ? 'bg-indigo-600 text-white'
                                  : 'bg-teal-600 text-white',
                              )}
                            >
                              {batchLabel}
                            </span>
                          )}
                          <span className="font-bold text-slate-900 dark:text-white">
                            {sub?.code ?? 'SUB'}
                          </span>
                        </div>
                        {room && (
                          <span className="mt-0.5 text-[10px] font-medium text-slate-500 dark:text-slate-400">
                            {room}
                          </span>
                        )}
                      </button>

                      {isSplit && rowBatch === 'B1' && (
                        <button
                          type="button"
                          title="Swap B1 & B2 for this slot"
                          aria-label={`Swap B1 and B2 on ${dayInfo.label} P${p}`}
                          onClick={() =>
                            swapSlotBatchSplit(
                              semester.id,
                              dayInfo.day,
                              p,
                              (p + colSpan - 1) as PeriodNumber,
                            )
                          }
                          className="absolute right-1 top-1 hidden rounded bg-white/90 p-0.5 text-slate-600 shadow hover:text-indigo-600 group-hover:inline-flex dark:bg-slate-900 dark:text-slate-300"
                        >
                          <ArrowLeftRight className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  </td>
                );
              };

              const insertLunchCellIfNeeded = (
                p: PeriodNumber,
                targetRow: ReactNode[],
              ) => {
                if (p === 4 && dayIdx === 0) {
                  targetRow.push(
                    <td
                      key="lunch-merged-col"
                      rowSpan={DAYS.length * 2}
                      className="border-b border-r border-slate-200 bg-amber-50/50 px-1 text-[10px] font-bold tracking-widest text-amber-800 dark:border-slate-800 dark:bg-amber-950/20 dark:text-amber-300"
                    >
                      <div className="[writing-mode:vertical-rl] mx-auto rotate-180">
                        LUNCH BREAK
                      </div>
                    </td>,
                  );
                }
              };

              for (const p of PERIOD_NUMBERS) {
                insertLunchCellIfNeeded(p, rowB1Cells);
                if (coveredB1.has(p)) {
                  continue;
                }
                const entryB1 = findEntryFor(dayInfo.day, p, 'B1');
                const entryB2 = findEntryFor(dayInfo.day, p, 'B2');

                // Shared non-split slot covering both B1 and B2 identically
                if (
                  entryB1 &&
                  entryB2 &&
                  entryB1.id === entryB2.id &&
                  !entryB1.batchSplit &&
                  p === entryB1.startPeriod
                ) {
                  const span = entryB1.periodSpan;
                  for (let k = 0; k < span; k += 1) {
                    coveredB1.add((p + k) as PeriodNumber);
                    coveredB2.add((p + k) as PeriodNumber);
                  }
                  rowB1Cells.push(
                    renderPeriodCell(p, entryB1, 'B1', 2, span, undefined),
                  );
                  continue;
                }

                // Empty for both B1 and B2
                if (!entryB1 && !entryB2) {
                  coveredB1.add(p);
                  coveredB2.add(p);
                  rowB1Cells.push(
                    renderPeriodCell(p, undefined, 'B1', 2, 1, undefined),
                  );
                  continue;
                }

                // Split cell (either batchSplit or distinct B1/B2 entries)
                if (entryB1 && p === entryB1.startPeriod) {
                  const span = entryB1.periodSpan;
                  for (let k = 0; k < span; k += 1) {
                    coveredB1.add((p + k) as PeriodNumber);
                  }
                  rowB1Cells.push(
                    renderPeriodCell(p, entryB1, 'B1', 1, span, 'B1'),
                  );
                } else {
                  coveredB1.add(p);
                  rowB1Cells.push(
                    renderPeriodCell(p, undefined, 'B1', 1, 1, 'B1'),
                  );
                }
              }

              for (const p of PERIOD_NUMBERS) {
                if (coveredB2.has(p)) {
                  continue;
                }
                const entryB2 = findEntryFor(dayInfo.day, p, 'B2');
                if (entryB2 && p === entryB2.startPeriod) {
                  const span = entryB2.periodSpan;
                  for (let k = 0; k < span; k += 1) {
                    coveredB2.add((p + k) as PeriodNumber);
                  }
                  rowB2Cells.push(
                    renderPeriodCell(p, entryB2, 'B2', 1, span, 'B2'),
                  );
                } else {
                  coveredB2.add(p);
                  rowB2Cells.push(
                    renderPeriodCell(p, undefined, 'B2', 1, 1, 'B2'),
                  );
                }
              }

              return (
                <Fragment key={dayInfo.day}>
                  <tr className="bg-white dark:bg-slate-900">
                    <td
                      rowSpan={2}
                      className="border-b border-r border-slate-200 bg-slate-50 px-2.5 py-2 text-left font-bold text-slate-800 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-100"
                    >
                      {dayInfo.short}
                    </td>
                    {rowB1Cells}
                  </tr>
                  <tr className="bg-white dark:bg-slate-900">
                    {rowB2Cells}
                  </tr>
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Slot Editor Modal */}
      {draft && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Edit Timetable Slot"
        >
          <form
            onSubmit={handleSaveDraft}
            className="w-full max-w-md space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Pencil className="h-4 w-4 text-indigo-600" />
                <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                  Edit Timetable Slot &mdash;{' '}
                  {DAYS.find((d) => d.day === draft.dayOfWeek)?.label} P
                  {draft.startPeriod}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setDraft(null)}
                aria-label="Close slot editor"
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {semester.subjects.length === 0 ? (
              <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-800 dark:bg-amber-950/50 dark:text-amber-200">
                Add at least one subject in the Subjects section above before
                assigning classes to the timetable.
              </p>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <label className="block">
                    <span className="mb-1 block font-medium text-slate-600 dark:text-slate-400">
                      Start Period
                    </span>
                    <select
                      value={draft.startPeriod}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          startPeriod: Number(e.target.value) as PeriodNumber,
                        })
                      }
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 dark:border-slate-700 dark:bg-slate-950"
                    >
                      {PERIOD_NUMBERS.map((p) => (
                        <option key={p} value={p}>
                          P{p}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="block">
                    <span className="mb-1 block font-medium text-slate-600 dark:text-slate-400">
                      Period Span
                    </span>
                    <select
                      value={draft.periodSpan}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          periodSpan: Number(e.target.value),
                        })
                      }
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 dark:border-slate-700 dark:bg-slate-950"
                    >
                      {[1, 2, 3, 4].map((span) => (
                        <option
                          key={span}
                          value={span}
                          disabled={draft.startPeriod + span - 1 > 8}
                        >
                          {span} Period{span > 1 ? 's' : ''}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <div className="text-xs">
                  <span className="mb-1 block font-medium text-slate-600 dark:text-slate-400">
                    Batch Mode
                  </span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: 'shared', label: 'Both (ALL)' },
                        { id: 'split', label: 'Split B1/B2' },
                        { id: 'single_batch', label: 'Single Batch' },
                      ] as const
                    ).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setDraft({ ...draft, mode: m.id })}
                        className={cn(
                          'rounded-lg border px-2 py-1.5 text-xs font-semibold',
                          draft.mode === m.id
                            ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                            : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300',
                        )}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>

                {draft.mode === 'split' ? (
                  <div className="space-y-3 text-xs">
                    <div className="grid grid-cols-3 gap-2">
                      <label className="col-span-2 block">
                        <span className="mb-1 block font-semibold text-indigo-700 dark:text-indigo-300">
                          Top (B1) Subject
                        </span>
                        <select
                          value={draft.b1SubjectId}
                          onChange={(e) =>
                            setDraft({ ...draft, b1SubjectId: e.target.value })
                          }
                          className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 dark:border-slate-700 dark:bg-slate-950"
                        >
                          {semester.subjects.map((sub) => (
                            <option key={sub.id} value={sub.id}>
                              {sub.code} — {sub.name}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="block">
                        <span className="mb-1 block text-slate-500">
                          B1 Room
                        </span>
                        <input
                          type="text"
                          value={draft.b1Room}
                          onChange={(e) =>
                            setDraft({ ...draft, b1Room: e.target.value })
                          }
                          className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 dark:border-slate-700 dark:bg-slate-950"
                        />
                      </label>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <label className="col-span-2 block">
                        <span className="mb-1 block font-semibold text-teal-700 dark:text-teal-300">
                          Bottom (B2) Subject
                        </span>
                        <select
                          value={draft.b2SubjectId}
                          onChange={(e) =>
                            setDraft({ ...draft, b2SubjectId: e.target.value })
                          }
                          className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 dark:border-slate-700 dark:bg-slate-950"
                        >
                          {semester.subjects.map((sub) => (
                            <option key={sub.id} value={sub.id}>
                              {sub.code} — {sub.name}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="block">
                        <span className="mb-1 block text-slate-500">
                          B2 Room
                        </span>
                        <input
                          type="text"
                          value={draft.b2Room}
                          onChange={(e) =>
                            setDraft({ ...draft, b2Room: e.target.value })
                          }
                          className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 dark:border-slate-700 dark:bg-slate-950"
                        />
                      </label>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        setDraft({
                          ...draft,
                          b1SubjectId: draft.b2SubjectId,
                          b2SubjectId: draft.b1SubjectId,
                          b1Room: draft.b2Room,
                          b2Room: draft.b1Room,
                        })
                      }
                      className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                    >
                      <ArrowLeftRight className="h-3.5 w-3.5" />
                      Swap B1 &harr; B2
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3 text-xs">
                    {draft.mode === 'single_batch' && (
                      <label className="block">
                        <span className="mb-1 block font-medium text-slate-600 dark:text-slate-400">
                          Target Batch
                        </span>
                        <select
                          value={draft.batchScope}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              batchScope: e.target.value as 'B1' | 'B2',
                            })
                          }
                          className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 dark:border-slate-700 dark:bg-slate-950"
                        >
                          <option value="B1">Batch B1 only</option>
                          <option value="B2">Batch B2 only</option>
                        </select>
                      </label>
                    )}

                    <label className="block">
                      <span className="mb-1 block font-medium text-slate-600 dark:text-slate-400">
                        Subject
                      </span>
                      <select
                        value={draft.subjectId}
                        onChange={(e) =>
                          setDraft({ ...draft, subjectId: e.target.value })
                        }
                        className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 dark:border-slate-700 dark:bg-slate-950"
                      >
                        {semester.subjects.map((sub) => (
                          <option key={sub.id} value={sub.id}>
                            {sub.code} — {sub.name}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="block">
                      <span className="mb-1 block font-medium text-slate-600 dark:text-slate-400">
                        Room (optional)
                      </span>
                      <input
                        type="text"
                        placeholder="e.g. SSH-1, NSH-2"
                        value={draft.room}
                        onChange={(e) =>
                          setDraft({ ...draft, room: e.target.value })
                        }
                        className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 dark:border-slate-700 dark:bg-slate-950"
                      />
                    </label>
                  </div>
                )}
              </>
            )}

            <div className="flex items-center justify-between pt-2">
              {draft.entryId ? (
                <button
                  type="button"
                  onClick={() => {
                    if (draft.entryId) {
                      deleteTimetableEntry(semester.id, draft.entryId);
                    }
                    setDraft(null);
                  }}
                  className="inline-flex items-center gap-1 rounded-xl border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:border-rose-900 dark:hover:bg-rose-950/50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Clear Slot
                </button>
              ) : (
                <span />
              )}

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setDraft(null)}
                  className="rounded-xl border border-slate-200 px-3.5 py-1.5 text-xs font-medium text-slate-700 dark:border-slate-700 dark:text-slate-200"
                >
                  Cancel
                </button>
                {semester.subjects.length > 0 && (
                  <button
                    type="submit"
                    className="rounded-xl bg-indigo-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                  >
                    Save Slot
                  </button>
                )}
              </div>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}
