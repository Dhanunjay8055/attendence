import type {
  AttendanceStatus,
  BatchId,
  CountingMode,
  DayOfWeek,
  DayRecord,
  DayVisualStatus,
  HolidayEvent,
  OdRule,
  PeriodNumber,
  PeriodTiming,
  ResolvedBlock,
  ResolvedDay,
  Semester,
  SlotMark,
  Subject,
  TimetableEntry,
} from '../types/attendance';
import { getWeekday, toAcademicDayOfWeek } from './dateUtils';

export interface SemesterOverlapWarning {
  semesterA: Semester;
  semesterB: Semester;
  overlapStart: string;
  overlapEnd: string;
}

export function findSemesterOverlaps(semesters: Semester[]): SemesterOverlapWarning[] {
  const warnings: SemesterOverlapWarning[] = [];
  for (let i = 0; i < semesters.length; i += 1) {
    for (let j = i + 1; j < semesters.length; j += 1) {
      const a = semesters[i];
      const b = semesters[j];
      if (!a.startDate || !a.endDate || !b.startDate || !b.endDate) {
        continue;
      }
      const overlapStart = a.startDate > b.startDate ? a.startDate : b.startDate;
      const overlapEnd = a.endDate < b.endDate ? a.endDate : b.endDate;
      if (overlapStart <= overlapEnd) {
        warnings.push({
          semesterA: a,
          semesterB: b,
          overlapStart,
          overlapEnd,
        });
      }
    }
  }
  return warnings;
}

export function getSemesterForDate(
  dateStr: string,
  semesters: Semester[],
  preferredSemesterId?: string,
): Semester | null {
  const matching = semesters.filter(
    (s) => s.startDate <= dateStr && dateStr <= s.endDate,
  );
  if (matching.length === 0) {
    return null;
  }
  if (preferredSemesterId) {
    const preferred = matching.find((s) => s.id === preferredSemesterId);
    if (preferred) {
      return preferred;
    }
  }
  return matching[0];
}

export function getHolidayEventForDate(
  dateStr: string,
  holidays: HolidayEvent[],
): HolidayEvent | null {
  const matched = holidays.find(
    (h) => h.startDate <= dateStr && dateStr <= h.endDate,
  );
  return matched ?? null;
}

export function getPeriodTimingMap(
  timings: PeriodTiming[],
): Map<PeriodNumber, PeriodTiming> {
  const map = new Map<PeriodNumber, PeriodTiming>();
  for (const item of timings) {
    if (item.kind === 'period' && item.periodNumber) {
      map.set(item.periodNumber, item);
    }
  }
  return map;
}

export function formatPeriodRangeTime(
  startPeriod: PeriodNumber,
  endPeriod: PeriodNumber,
  timingMap: Map<PeriodNumber, PeriodTiming>,
): string {
  const start = timingMap.get(startPeriod);
  const end = timingMap.get(endPeriod);
  if (!start || !end) {
    return `P${startPeriod}–P${endPeriod}`;
  }
  return `${start.startTime} – ${end.endTime}`;
}

function getEffectiveEntrySubject(
  entry: TimetableEntry,
  activeBatch: BatchId,
): { subjectId: string; room?: string; batchTag?: BatchId } | null {
  if (entry.batchScope === 'B1' && activeBatch !== 'B1') {
    return null;
  }
  if (entry.batchScope === 'B2' && activeBatch !== 'B2') {
    return null;
  }
  if (entry.batchSplit) {
    const subjectId = entry.batchSplit[activeBatch];
    if (!subjectId) {
      return null;
    }
    const room = entry.batchRooms?.[activeBatch] ?? entry.room;
    return { subjectId, room, batchTag: activeBatch };
  }
  if (!entry.subjectId) {
    return null;
  }
  return {
    subjectId: entry.subjectId,
    room: entry.room,
    batchTag: entry.batchScope === 'B1' || entry.batchScope === 'B2' ? entry.batchScope : undefined,
  };
}

export function resolveBlockEffectiveStatus(
  statuses: AttendanceStatus[],
  odRule: OdRule,
): AttendanceStatus | 'mixed' {
  if (statuses.length === 0) {
    return 'unmarked';
  }
  const unique = new Set(statuses);
  if (unique.size === 1) {
    return statuses[0];
  }
  const nonUnmarked = statuses.filter((s) => s !== 'unmarked');
  if (nonUnmarked.length === 0) {
    return 'unmarked';
  }
  // Distinguish pure mixed vs partially marked
  if (unique.has('unmarked') && nonUnmarked.length > 0) {
    return 'mixed';
  }
  const attendedCount = nonUnmarked.filter(
    (s) => s === 'present' || (odRule === 'present' && s === 'od'),
  ).length;
  const absentCount = nonUnmarked.filter((s) => s === 'absent').length;
  if (attendedCount > 0 && absentCount > 0) {
    return 'mixed';
  }
  return 'mixed';
}

export function summarizeBlockForCounting(
  block: ResolvedBlock,
  countingMode: CountingMode,
  odRule: OdRule,
): {
  present: number;
  absent: number;
  od: number;
  cancelled: number;
  unmarked: number;
} {
  const statuses = block.periodNumbers.map(
    (p) => block.periodStatuses[p] ?? 'unmarked',
  );

  if (countingMode === 'period') {
    let present = 0;
    let absent = 0;
    let od = 0;
    let cancelled = 0;
    let unmarked = 0;
    for (const st of statuses) {
      if (st === 'present') present += 1;
      else if (st === 'absent') absent += 1;
      else if (st === 'od') od += 1;
      else if (st === 'cancelled') cancelled += 1;
      else unmarked += 1;
    }
    return { present, absent, od, cancelled, unmarked };
  }

  // Session-based mode: entire block counts as 1 session
  const nonUnmarked = statuses.filter((s) => s !== 'unmarked');
  if (nonUnmarked.length === 0) {
    return { present: 0, absent: 0, od: 0, cancelled: 0, unmarked: 1 };
  }
  const nonCancelled = nonUnmarked.filter((s) => s !== 'cancelled');
  if (nonCancelled.length === 0) {
    return { present: 0, absent: 0, od: 0, cancelled: 1, unmarked: 0 };
  }
  const presentCount = nonCancelled.filter((s) => s === 'present').length;
  const odCount = nonCancelled.filter((s) => s === 'od').length;
  const absentCount = nonCancelled.filter((s) => s === 'absent').length;

  const attendedVotes = presentCount + (odRule === 'present' ? odCount : 0);
  if (odCount > 0 && presentCount === 0 && absentCount === 0) {
    return { present: 0, absent: 0, od: 1, cancelled: 0, unmarked: 0 };
  }
  if (attendedVotes >= absentCount && (presentCount > 0 || odCount > 0)) {
    return { present: 1, absent: 0, od: 0, cancelled: 0, unmarked: 0 };
  }
  if (absentCount > 0) {
    return { present: 0, absent: 1, od: 0, cancelled: 0, unmarked: 0 };
  }
  return { present: 0, absent: 0, od: 0, cancelled: 0, unmarked: 1 };
}

function buildResolvedBlockFromPeriods(params: {
  blockKey: string;
  periodNumbers: PeriodNumber[];
  subjectId?: string;
  subjectCode: string;
  subjectName: string;
  category: ResolvedBlock['category'];
  color: string;
  room?: string;
  trackInStats: boolean;
  isOverridden: boolean;
  batchTag?: BatchId;
  dayRecord?: DayRecord;
  timingMap: Map<PeriodNumber, PeriodTiming>;
  odRule: OdRule;
}): ResolvedBlock {
  const {
    blockKey,
    periodNumbers,
    subjectId,
    subjectCode,
    subjectName,
    category,
    color,
    room,
    trackInStats,
    isOverridden,
    batchTag,
    dayRecord,
    timingMap,
    odRule,
  } = params;
  const startPeriod = periodNumbers[0];
  const endPeriod = periodNumbers[periodNumbers.length - 1];
  const periodStatuses: Partial<Record<PeriodNumber, AttendanceStatus>> = {};
  const statusList: AttendanceStatus[] = [];

  for (const p of periodNumbers) {
    const st = dayRecord?.periods?.[p]?.status ?? 'unmarked';
    periodStatuses[p] = st;
    statusList.push(st);
  }

  return {
    blockKey,
    startPeriod,
    endPeriod,
    span: periodNumbers.length,
    periodNumbers,
    timeRange: formatPeriodRangeTime(startPeriod, endPeriod, timingMap),
    periodLabel:
      periodNumbers.length === 1
        ? `P${startPeriod}`
        : `P${startPeriod}–P${endPeriod}`,
    subjectId,
    subjectCode,
    subjectName,
    category,
    color,
    room,
    trackInStats,
    isOverridden,
    batchTag,
    periodStatuses,
    effectiveStatus: resolveBlockEffectiveStatus(statusList, odRule),
  };
}

export function resolveDay(params: {
  date: string;
  semesters: Semester[];
  periodTimings: PeriodTiming[];
  holidays: HolidayEvent[];
  dayRecords: Record<string, DayRecord>;
  countingMode: CountingMode;
  odRule: OdRule;
  preferredSemesterId?: string;
}): ResolvedDay {
  const {
    date,
    semesters,
    periodTimings,
    holidays,
    dayRecords,
    countingMode,
    odRule,
    preferredSemesterId,
  } = params;

  const weekday = getWeekday(date);
  const isSunday = weekday === 0;
  const dayOfWeek: DayOfWeek | null = toAcademicDayOfWeek(weekday);
  const semester = getSemesterForDate(date, semesters, preferredSemesterId);
  const holidayEvent = getHolidayEventForDate(date, holidays);
  const dayRecord = dayRecords[date];

  // Determine holiday status: manual day override takes priority over calendar event
  let isHoliday = false;
  let holidayReason: string | null = null;
  if (dayRecord?.dayHoliday !== undefined) {
    isHoliday = dayRecord.dayHoliday.isHoliday;
    holidayReason = dayRecord.dayHoliday.isHoliday
      ? dayRecord.dayHoliday.reason?.trim() || 'Marked Holiday'
      : null;
  } else if (holidayEvent && holidayEvent.countsAsHoliday) {
    isHoliday = true;
    holidayReason = holidayEvent.name;
  } else if (isSunday) {
    isHoliday = true;
    holidayReason = 'Sunday · Weekly Off';
  }

  const timingMap = getPeriodTimingMap(periodTimings);
  const subjectMap = new Map<string, Subject>();
  if (semester) {
    for (const sub of semester.subjects) {
      subjectMap.set(sub.id, sub);
    }
  }

  const blocks: ResolvedBlock[] = [];
  const coveredPeriods = new Set<PeriodNumber>();

  if (semester && dayOfWeek !== null && !isHoliday) {
    const dayEntries = semester.weeklySchedule
      .filter((e) => e.dayOfWeek === dayOfWeek)
      .sort((a, b) => a.startPeriod - b.startPeriod);

    for (const entry of dayEntries) {
      const effective = getEffectiveEntrySubject(entry, semester.activeBatch);
      if (!effective) {
        continue;
      }
      const periodNumbers: PeriodNumber[] = [];
      for (let offset = 0; offset < entry.periodSpan; offset += 1) {
        const p = entry.startPeriod + offset;
        if (p >= 1 && p <= 8) {
          periodNumbers.push(p as PeriodNumber);
        }
      }
      if (periodNumbers.length === 0) {
        continue;
      }

      const hasOverrideInBlock = periodNumbers.some(
        (p) => Boolean(dayRecord?.overrides?.[p]),
      );

      if (!hasOverrideInBlock) {
        const sub = subjectMap.get(effective.subjectId);
        const firstMark: SlotMark | undefined = dayRecord?.periods?.[periodNumbers[0]];
        const subjectCode = sub?.code ?? firstMark?.subjectCode ?? 'SUB';
        const subjectName = sub?.name ?? firstMark?.subjectName ?? 'Unknown Subject';
        const category = sub?.category ?? firstMark?.category ?? 'Theory';
        const color = sub?.color ?? firstMark?.color ?? '#64748b';
        const room = effective.room ?? sub?.room;
        const trackInStats = sub?.trackInStats ?? true;

        blocks.push(
          buildResolvedBlockFromPeriods({
            blockKey: `${entry.id}-${periodNumbers[0]}`,
            periodNumbers,
            subjectId: sub?.id ?? effective.subjectId,
            subjectCode,
            subjectName,
            category,
            color,
            room,
            trackInStats,
            isOverridden: false,
            batchTag: effective.batchTag,
            dayRecord,
            timingMap,
            odRule,
          }),
        );
        for (const p of periodNumbers) {
          coveredPeriods.add(p);
        }
      } else {
        // Split block so overridden period(s) render cleanly
        for (const p of periodNumbers) {
          const override = dayRecord?.overrides?.[p];
          const overrideSub = override?.subjectId
            ? subjectMap.get(override.subjectId)
            : undefined;
          const baseSub = subjectMap.get(effective.subjectId);
          const mark = dayRecord?.periods?.[p];

          const targetSub = overrideSub ?? (!override?.customCode ? baseSub : undefined);
          const subjectCode =
            override?.customCode?.trim() ||
            targetSub?.code ||
            mark?.subjectCode ||
            'SUB';
          const subjectName =
            override?.customName?.trim() ||
            targetSub?.name ||
            mark?.subjectName ||
            subjectCode;
          const category =
            override?.category ?? targetSub?.category ?? mark?.category ?? 'Theory';
          const color = targetSub?.color ?? mark?.color ?? '#0ea5e9';
          const room = override?.room ?? effective.room ?? targetSub?.room;
          const trackInStats = targetSub?.trackInStats ?? true;

          blocks.push(
            buildResolvedBlockFromPeriods({
              blockKey: `${entry.id}-p${p}`,
              periodNumbers: [p],
              subjectId: targetSub?.id ?? override?.subjectId ?? effective.subjectId,
              subjectCode,
              subjectName,
              category,
              color,
              room,
              trackInStats,
              isOverridden: Boolean(override),
              batchTag: effective.batchTag,
              dayRecord,
              timingMap,
              odRule,
            }),
          );
          coveredPeriods.add(p);
        }
      }
    }
  }

  // Preserve historical marked periods or explicit per-date overrides outside the current timetable
  if (!isHoliday && dayRecord) {
    for (let pNum = 1; pNum <= 8; pNum += 1) {
      const p = pNum as PeriodNumber;
      if (coveredPeriods.has(p)) {
        continue;
      }
      const mark = dayRecord.periods?.[p];
      const override = dayRecord.overrides?.[p];
      const hasSavedMark = Boolean(mark && mark.status !== 'unmarked');
      if (!hasSavedMark && !override) {
        continue;
      }
      const overrideSub = override?.subjectId
        ? subjectMap.get(override.subjectId)
        : undefined;
      const markSub = mark?.subjectId ? subjectMap.get(mark.subjectId) : undefined;
      const sub = overrideSub ?? markSub;

      blocks.push(
        buildResolvedBlockFromPeriods({
          blockKey: `preserved-p${p}`,
          periodNumbers: [p],
          subjectId: sub?.id ?? override?.subjectId ?? mark?.subjectId,
          subjectCode:
            override?.customCode?.trim() ||
            sub?.code ||
            mark?.subjectCode ||
            `P${p}`,
          subjectName:
            override?.customName?.trim() ||
            sub?.name ||
            mark?.subjectName ||
            'Recorded Class',
          category:
            override?.category ?? sub?.category ?? mark?.category ?? 'Theory',
          color: sub?.color ?? mark?.color ?? '#64748b',
          room: override?.room ?? sub?.room,
          trackInStats: sub?.trackInStats ?? true,
          isOverridden: Boolean(override),
          dayRecord,
          timingMap,
          odRule,
        }),
      );
    }
  }

  blocks.sort((a, b) => a.startPeriod - b.startPeriod);

  const extraClasses = dayRecord?.extraClasses ?? [];

  // Compute day visual summary
  let attendedUnits = 0;
  let conductedUnits = 0;
  let cancelledUnits = 0;
  let odUnits = 0;
  let unmarkedUnits = 0;
  let totalScheduledUnits = 0;

  for (const block of blocks) {
    const counts = summarizeBlockForCounting(block, countingMode, odRule);
    const units =
      counts.present +
      counts.absent +
      counts.od +
      counts.cancelled +
      counts.unmarked;
    totalScheduledUnits += units;
    cancelledUnits += counts.cancelled;
    odUnits += counts.od;
    unmarkedUnits += counts.unmarked;
    attendedUnits += counts.present + (odRule === 'present' ? counts.od : 0);
    conductedUnits +=
      counts.present + counts.absent + (odRule === 'present' ? counts.od : 0);
  }

  for (const extra of extraClasses) {
    const weight = countingMode === 'period' ? Math.max(1, extra.span) : 1;
    totalScheduledUnits += weight;
    if (extra.status === 'present') {
      attendedUnits += weight;
      conductedUnits += weight;
    } else if (extra.status === 'absent') {
      conductedUnits += weight;
    } else if (extra.status === 'od') {
      odUnits += weight;
      if (odRule === 'present') {
        attendedUnits += weight;
        conductedUnits += weight;
      }
    } else if (extra.status === 'cancelled') {
      cancelledUnits += weight;
    } else {
      unmarkedUnits += weight;
    }
  }

  let visualStatus: DayVisualStatus;
  if (isHoliday && extraClasses.length === 0 && conductedUnits === 0) {
    visualStatus = 'holiday';
  } else if (conductedUnits === 0) {
    visualStatus = isHoliday ? 'holiday' : 'unmarked';
  } else if (attendedUnits === conductedUnits) {
    visualStatus = 'present';
  } else if (attendedUnits === 0) {
    visualStatus = 'absent';
  } else {
    visualStatus = 'mixed';
  }

  const percentage =
    conductedUnits > 0 ? (attendedUnits / conductedUnits) * 100 : null;

  return {
    date,
    weekday,
    isSunday,
    semester,
    isHoliday,
    holidayReason,
    holidayEvent,
    blocks,
    extraClasses,
    note: dayRecord?.note ?? '',
    summary: {
      visualStatus,
      attendedUnits,
      conductedUnits,
      cancelledUnits,
      odUnits,
      unmarkedUnits,
      totalScheduledUnits,
      percentage,
    },
  };
}
