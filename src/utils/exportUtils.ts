import { ACADEMIC_YEAR_DATES } from '../data/academicYear';
import type { AttendanceAppState } from '../types/attendance';
import { getTodayLocalDateStr, WEEKDAY_SHORT } from './dateUtils';
import { resolveDay } from './scheduleResolver';

function escapeCsvCell(value: string): string {
  if (
    value.includes(',') ||
    value.includes('"') ||
    value.includes('\n') ||
    value.includes('\r')
  ) {
    return `"${value.replaceAll('"', '""')}"`;
  }
  return value;
}

function triggerFileDownload(
  content: string,
  filename: string,
  mimeType: string,
): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

export function exportStateAsJson(state: AttendanceAppState): void {
  const today = getTodayLocalDateStr();
  const content = JSON.stringify(state, null, 2);
  triggerFileDownload(
    content,
    `attendance_tracker_backup_${today}.json`,
    'application/json;charset=utf-8',
  );
}

export function exportAttendanceAsCsv(state: AttendanceAppState): void {
  const header = [
    'Date',
    'Weekday',
    'Semester',
    'Holiday',
    'Slot',
    'Time',
    'SubjectCode',
    'SubjectName',
    'Category',
    'Batch',
    'Status',
    'Note',
  ];

  const rows: string[][] = [header];

  for (const date of ACADEMIC_YEAR_DATES) {
    const resolved = resolveDay({
      date,
      semesters: state.semesters,
      periodTimings: state.periodTimings,
      holidays: state.holidays,
      dayRecords: state.dayRecords,
      countingMode: state.settings.countingMode,
      odRule: state.settings.odRule,
      preferredSemesterId: state.settings.activeSemesterId,
    });

    const weekday = WEEKDAY_SHORT[resolved.weekday];
    const semName = resolved.semester?.name ?? 'Semester Break';
    const holidayLabel = resolved.isHoliday
      ? resolved.holidayReason ?? 'Holiday'
      : '';

    for (const block of resolved.blocks) {
      for (const p of block.periodNumbers) {
        const status = block.periodStatuses[p] ?? 'unmarked';
        rows.push([
          date,
          weekday,
          semName,
          holidayLabel,
          `P${p}`,
          block.timeRange,
          block.subjectCode,
          block.subjectName,
          block.category,
          block.batchTag ?? resolved.semester?.activeBatch ?? '',
          status,
          resolved.note,
        ]);
      }
    }

    for (const extra of resolved.extraClasses) {
      rows.push([
        date,
        weekday,
        semName,
        holidayLabel,
        extra.label,
        extra.timeRange,
        extra.subjectCode,
        extra.subjectName,
        extra.category,
        'Extra',
        extra.status,
        resolved.note,
      ]);
    }
  }

  const csvText = rows
    .map((row) => row.map((cell) => escapeCsvCell(cell)).join(','))
    .join('\r\n');

  const today = getTodayLocalDateStr();
  triggerFileDownload(
    csvText,
    `attendance_report_${today}.csv`,
    'text/csv;charset=utf-8',
  );
}
