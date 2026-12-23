import { ATTENDANCE_STATUS, ATTENDANCE_ZONE } from '../constants/attendance';
import { ACADEMIC_MONTHS, ACADEMIC_YEAR_DATES } from '../data/academicYear';
import { enumerateDates, getMonthKey } from './dateUtils';
import { resolveDay, summarizeBlockForCounting } from './scheduleResolver';

function emptyTallies() {
  return { present: 0, absent: 0, od: 0, cancelled: 0, unmarked: 0 };
}

export function classifyZone(percentage, targetPercentage, condonationPercentage) {
  if (percentage === null) {
    return ATTENDANCE_ZONE.NONE;
  }
  if (percentage >= targetPercentage - 1e-9) {
    return ATTENDANCE_ZONE.SAFE;
  }
  if (percentage >= condonationPercentage - 1e-9) {
    return ATTENDANCE_ZONE.WARNING;
  }
  return ATTENDANCE_ZONE.DANGER;
}

export function computeAttendanceCounts(
  tallies,
  targetPercentage,
  condonationPercentage,
  odRule,
) {
  const odPresent = odRule === 'present' ? tallies.od : 0;
  const attended = tallies.present + odPresent;
  const conducted = tallies.present + tallies.absent + odPresent;
  const percentage = conducted > 0 ? (attended / conducted) * 100 : null;
  const zone = classifyZone(percentage, targetPercentage, condonationPercentage);

  const r = targetPercentage / 100;
  let safeToSkip = null;
  let mustAttend = null;
  let cannotRecover100 = false;

  if (conducted > 0) {
    const ratio = attended / conducted;
    if (ratio >= r - 1e-9) {
      if (r > 0) {
        safeToSkip = Math.max(0, Math.floor(attended / r - conducted + 1e-9));
      }
    } else if (r >= 1 - 1e-9) {
      cannotRecover100 = true;
    } else {
      mustAttend = Math.max(
        1,
        Math.ceil((r * conducted - attended) / (1 - r) - 1e-9),
      );
    }
  }

  return {
    present: tallies.present,
    absent: tallies.absent,
    od: tallies.od,
    cancelled: tallies.cancelled,
    unmarked: tallies.unmarked,
    attended,
    conducted,
    percentage,
    zone,
    safeToSkip,
    mustAttend,
    cannotRecover100,
  };
}

export function getScopeDatesAndSemesters(state, scope) {
  if (scope === 'full_year') {
    return {
      dates: [...ACADEMIC_YEAR_DATES],
      scopedSemesters: state.semesters,
    };
  }
  const targetSemesterId =
    scope === 'active_semester' ? state.settings.activeSemesterId : scope;
  const sem =
    state.semesters.find((s) => s.id === targetSemesterId) ?? state.semesters[0];
  if (!sem) {
    return { dates: [...ACADEMIC_YEAR_DATES], scopedSemesters: [] };
  }
  return {
    dates: ACADEMIC_YEAR_DATES.filter(
      (d) => d >= sem.startDate && d <= sem.endDate,
    ),
    scopedSemesters: [sem],
  };
}

export function computeAnalytics(state, scope) {
  const { dates, scopedSemesters } = getScopeDatesAndSemesters(state, scope);
  const preferredSemesterId =
    scope === 'full_year'
      ? state.settings.activeSemesterId
      : scopedSemesters[0]?.id ?? state.settings.activeSemesterId;

  const overallTallies = emptyTallies();
  const subjectAccumulators = new Map();

  for (const sem of scopedSemesters) {
    for (const sub of sem.subjects) {
      const key = `${sem.id}::${sub.id}`;
      subjectAccumulators.set(key, {
        subjectId: sub.id,
        code: sub.code,
        name: sub.name,
        category: sub.category,
        color: sub.color,
        room: sub.room,
        trackInStats: sub.trackInStats,
        semesterId: sem.id,
        semesterName: sem.name,
        tallies: emptyTallies(),
      });
    }
  }

  const monthTallies = new Map();
  for (const m of ACADEMIC_MONTHS) {
    monthTallies.set(m.key, emptyTallies());
  }

  const resolvedDays = new Map();
  let markedDaysCount = 0;
  let unmarkedWorkingDaysCount = 0;
  let holidaysCount = 0;

  const { countingMode, odRule, targetPercentage, condonationPercentage } =
    state.settings;

  for (const date of dates) {
    const resolved = resolveDay({
      date,
      semesters: state.semesters,
      periodTimings: state.periodTimings,
      holidays: state.holidays,
      dayRecords: state.dayRecords,
      countingMode,
      odRule,
      preferredSemesterId,
    });
    resolvedDays.set(date, resolved);

    if (resolved.isHoliday) {
      holidaysCount += 1;
    } else if (resolved.summary.conductedUnits > 0) {
      markedDaysCount += 1;
    } else if (resolved.blocks.length > 0 || resolved.extraClasses.length > 0) {
      unmarkedWorkingDaysCount += 1;
    }

    const semId = resolved.semester?.id ?? 'unassigned';
    const semName = resolved.semester?.name ?? 'Semester Break / Extra';
    const mKey = getMonthKey(date);
    const mTally = monthTallies.get(mKey);

    for (const block of resolved.blocks) {
      const counts = summarizeBlockForCounting(block, countingMode, odRule);
      const subKey = block.subjectId
        ? `${semId}::${block.subjectId}`
        : `${semId}::code::${block.subjectCode}`;

      let acc = subjectAccumulators.get(subKey);
      if (!acc) {
        acc = {
          subjectId: block.subjectId ?? block.subjectCode,
          code: block.subjectCode,
          name: block.subjectName,
          category: block.category,
          color: block.color,
          room: block.room,
          trackInStats: block.trackInStats,
          semesterId: semId,
          semesterName: semName,
          tallies: emptyTallies(),
        };
        subjectAccumulators.set(subKey, acc);
      }

      acc.tallies.present += counts.present;
      acc.tallies.absent += counts.absent;
      acc.tallies.od += counts.od;
      acc.tallies.cancelled += counts.cancelled;
      acc.tallies.unmarked += counts.unmarked;

      if (block.trackInStats) {
        overallTallies.present += counts.present;
        overallTallies.absent += counts.absent;
        overallTallies.od += counts.od;
        overallTallies.cancelled += counts.cancelled;
        overallTallies.unmarked += counts.unmarked;
        if (mTally) {
          mTally.present += counts.present;
          mTally.absent += counts.absent;
          mTally.od += counts.od;
          mTally.cancelled += counts.cancelled;
          mTally.unmarked += counts.unmarked;
        }
      }
    }

    for (const extra of resolved.extraClasses) {
      const weight = countingMode === 'period' ? Math.max(1, extra.span) : 1;
      const subKey = extra.subjectId
        ? `${semId}::${extra.subjectId}`
        : `${semId}::code::${extra.subjectCode}`;
      let acc = subjectAccumulators.get(subKey);
      if (!acc) {
        acc = {
          subjectId: extra.subjectId ?? extra.subjectCode,
          code: extra.subjectCode,
          name: extra.subjectName,
          category: extra.category,
          color: extra.color,
          room: extra.room,
          trackInStats: extra.trackInStats,
          semesterId: semId,
          semesterName: semName,
          tallies: emptyTallies(),
        };
        subjectAccumulators.set(subKey, acc);
      }

      if (extra.status === ATTENDANCE_STATUS.PRESENT) {
        acc.tallies.present += weight;
      } else if (extra.status === ATTENDANCE_STATUS.ABSENT) {
        acc.tallies.absent += weight;
      } else if (extra.status === ATTENDANCE_STATUS.OD) {
        acc.tallies.od += weight;
      } else if (extra.status === ATTENDANCE_STATUS.CANCELLED) {
        acc.tallies.cancelled += weight;
      } else {
        acc.tallies.unmarked += weight;
      }

      if (extra.trackInStats) {
        if (extra.status === ATTENDANCE_STATUS.PRESENT) {
          overallTallies.present += weight;
        } else if (extra.status === ATTENDANCE_STATUS.ABSENT) {
          overallTallies.absent += weight;
        } else if (extra.status === ATTENDANCE_STATUS.OD) {
          overallTallies.od += weight;
        } else if (extra.status === ATTENDANCE_STATUS.CANCELLED) {
          overallTallies.cancelled += weight;
        } else {
          overallTallies.unmarked += weight;
        }

        if (mTally) {
          if (extra.status === ATTENDANCE_STATUS.PRESENT) {
            mTally.present += weight;
          } else if (extra.status === ATTENDANCE_STATUS.ABSENT) {
            mTally.absent += weight;
          } else if (extra.status === ATTENDANCE_STATUS.OD) {
            mTally.od += weight;
          } else if (extra.status === ATTENDANCE_STATUS.CANCELLED) {
            mTally.cancelled += weight;
          } else {
            mTally.unmarked += weight;
          }
        }
      }
    }
  }

  const overall = computeAttendanceCounts(
    overallTallies,
    targetPercentage,
    condonationPercentage,
    odRule,
  );

  const subjects = Array.from(subjectAccumulators.values()).map((item) => {
    const counts = computeAttendanceCounts(
      item.tallies,
      targetPercentage,
      condonationPercentage,
      odRule,
    );
    return {
      ...counts,
      subjectId: item.subjectId,
      code: item.code,
      name: item.name,
      category: item.category,
      color: item.color,
      room: item.room,
      trackInStats: item.trackInStats,
      semesterId: item.semesterId,
      semesterName: item.semesterName,
    };
  });

  const scopedMonthKeys = new Set(dates.map((d) => getMonthKey(d)));
  const monthlyTrend = ACADEMIC_MONTHS.filter(
    (m) => scope === 'full_year' || scopedMonthKeys.has(m.key),
  ).map((m) => {
    const t = monthTallies.get(m.key) ?? emptyTallies();
    const counts = computeAttendanceCounts(
      t,
      targetPercentage,
      condonationPercentage,
      odRule,
    );
    return {
      monthKey: m.key,
      label: m.label,
      shortLabel: m.shortLabel,
      attended: counts.attended,
      conducted: counts.conducted,
      percentage: counts.percentage,
    };
  });

  return {
    overall,
    subjects,
    monthlyTrend,
    resolvedDays,
    markedDaysCount,
    unmarkedWorkingDaysCount,
    holidaysCount,
  };
}

export function simulateLeaveRange({ state, scope, fromDate, toDate, mode }) {
  const baseline = computeAnalytics(state, scope);
  const dates = enumerateDates(fromDate, toDate);
  const { countingMode, odRule, targetPercentage, condonationPercentage } =
    state.settings;

  const preferredSemesterId =
    scope === 'active_semester' || scope === 'full_year'
      ? state.settings.activeSemesterId
      : scope;

  let workingDays = 0;
  let skippedOffDays = 0;
  let simulatedClassesCount = 0;

  const addedBySubjectKey = new Map();

  for (const date of dates) {
    const resolved = resolveDay({
      date,
      semesters: state.semesters,
      periodTimings: state.periodTimings,
      holidays: state.holidays,
      dayRecords: state.dayRecords,
      countingMode,
      odRule,
      preferredSemesterId,
    });

    if (
      resolved.isHoliday ||
      resolved.isSunday ||
      resolved.blocks.length === 0
    ) {
      skippedOffDays += 1;
      continue;
    }

    workingDays += 1;
    const semId = resolved.semester?.id ?? 'unassigned';

    for (const block of resolved.blocks) {
      if (!block.trackInStats) {
        continue;
      }
      const weight = countingMode === 'period' ? block.span : 1;
      simulatedClassesCount += weight;
      const key = `${semId}::${block.subjectId ?? block.subjectCode}`;
      const existing = addedBySubjectKey.get(key);
      if (existing) {
        existing.count += weight;
      } else {
        addedBySubjectKey.set(key, {
          subjectId: block.subjectId ?? block.subjectCode,
          code: block.subjectCode,
          name: block.subjectName,
          color: block.color,
          count: weight,
        });
      }
    }
  }

  const projectedOverall = computeAttendanceCounts(
    {
      present:
        baseline.overall.present +
        (mode === 'present' ? simulatedClassesCount : 0),
      absent:
        baseline.overall.absent +
        (mode === 'absent' ? simulatedClassesCount : 0),
      od: baseline.overall.od,
      cancelled: baseline.overall.cancelled,
      unmarked: baseline.overall.unmarked,
    },
    targetPercentage,
    condonationPercentage,
    odRule,
  );

  const subjectProjections = baseline.subjects
    .filter((s) => s.trackInStats)
    .map((sub) => {
      const key = `${sub.semesterId}::${sub.subjectId}`;
      const added = addedBySubjectKey.get(key)?.count ?? 0;
      const proj = computeAttendanceCounts(
        {
          present: sub.present + (mode === 'present' ? added : 0),
          absent: sub.absent + (mode === 'absent' ? added : 0),
          od: sub.od,
          cancelled: sub.cancelled,
          unmarked: sub.unmarked,
        },
        targetPercentage,
        condonationPercentage,
        odRule,
      );
      return {
        subjectId: sub.subjectId,
        code: sub.code,
        name: sub.name,
        color: sub.color,
        addedClasses: added,
        currentPct: sub.percentage,
        projectedPct: proj.percentage,
        projectedZone: proj.zone,
      };
    });

  return {
    fromDate,
    toDate,
    mode,
    totalDays: dates.length,
    workingDays,
    skippedOffDays,
    simulatedClassesCount,
    currentOverall: baseline.overall,
    projectedOverall,
    subjectProjections,
  };
}
