import { ACADEMIC_YEAR_DATES } from './academicYear';
import type {
  AttendanceAppState,
  AttendanceStatus,
  DayRecord,
  PeriodNumber,
  SlotMark,
} from '../types/attendance';
import { resolveDay } from '../utils/scheduleResolver';

/**
 * Generates realistic demo attendance records across Dec 1, 2026 – Feb 20, 2027
 * so users can preview charts, alerts, and 365-day calendar heatmaps.
 * Only called manually when the user clicks "Load Demo Data" in Settings.
 */
export function buildDemoDayRecords(
  baseState: AttendanceAppState,
): Record<string, DayRecord> {
  const demoEndDate = '2027-02-20';
  const records: Record<string, DayRecord> = {};

  const sampleDates = ACADEMIC_YEAR_DATES.filter((d) => d <= demoEndDate);

  sampleDates.forEach((date, dayIdx) => {
    const resolved = resolveDay({
      date,
      semesters: baseState.semesters,
      periodTimings: baseState.periodTimings,
      holidays: baseState.holidays,
      dayRecords: {},
      countingMode: 'period',
      odRule: baseState.settings.odRule,
      preferredSemesterId: baseState.settings.activeSemesterId,
    });

    if (resolved.isHoliday || resolved.blocks.length === 0) {
      return;
    }

    const periods: Partial<Record<PeriodNumber, SlotMark>> = {};

    for (const block of resolved.blocks) {
      let status: AttendanceStatus = 'present';

      const code = block.subjectCode;
      if (code === 'DM' || code === 'IPR') {
        status = dayIdx % 3 === 0 ? 'absent' : 'present';
      } else if (code === 'MOOCS' || code === 'ENG') {
        status = dayIdx % 4 === 1 ? 'absent' : 'present';
      } else if (code === 'CC LAB 1' && dayIdx % 9 === 0) {
        status = 'od';
      } else if (dayIdx % 11 === 4 && block.startPeriod === 7) {
        status = 'cancelled';
      } else if (dayIdx % 7 === 2 && block.startPeriod <= 2) {
        status = 'absent';
      } else if (dayIdx === 18) {
        status = 'absent';
      }

      for (const p of block.periodNumbers) {
        periods[p] = {
          status,
          subjectId: block.subjectId,
          subjectCode: block.subjectCode,
          subjectName: block.subjectName,
          category: block.category,
          color: block.color,
        };
      }
    }

    records[date] = {
      date,
      periods,
      note:
        dayIdx === 18
          ? 'Sick leave (demo)'
          : dayIdx % 9 === 0
            ? 'Hackathon / Duty Leave (demo)'
            : undefined,
    };
  });

  return records;
}
