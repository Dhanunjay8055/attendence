import type { DayOfWeek, WeekdayIndex } from '../types/attendance';

export const ACADEMIC_START_DATE = '2026-12-01';
export const ACADEMIC_END_DATE = '2027-11-30';

const DATE_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;

export const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
export const WEEKDAY_SINGLE = ['S', 'M', 'T', 'W', 'T', 'F', 'S'] as const;
export const WEEKDAY_FULL = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const;

export const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

export const MONTH_SHORT_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

export interface DateParts {
  year: number;
  month: number; // 1..12
  day: number; // 1..31
}

export function parseDateParts(dateStr: string): DateParts | null {
  const match = DATE_REGEX.exec(dateStr);
  if (!match) {
    return null;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }
  const probe = new Date(Date.UTC(year, month - 1, day));
  if (
    probe.getUTCFullYear() !== year ||
    probe.getUTCMonth() + 1 !== month ||
    probe.getUTCDate() !== day
  ) {
    return null;
  }
  return { year, month, day };
}

export function isValidDateStr(dateStr: string): boolean {
  return parseDateParts(dateStr) !== null;
}

export function formatDateKey(year: number, month: number, day: number): string {
  const y = String(year).padStart(4, '0');
  const m = String(month).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getDaysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function getWeekday(dateStr: string): WeekdayIndex {
  const parts = parseDateParts(dateStr);
  if (!parts) {
    return 0;
  }
  return new Date(Date.UTC(parts.year, parts.month - 1, parts.day)).getUTCDay() as WeekdayIndex;
}

export function toAcademicDayOfWeek(weekday: WeekdayIndex): DayOfWeek | null {
  if (weekday === 0) {
    return null;
  }
  return weekday as DayOfWeek;
}

export function addDays(dateStr: string, deltaDays: number): string {
  const parts = parseDateParts(dateStr);
  if (!parts) {
    return dateStr;
  }
  const dt = new Date(Date.UTC(parts.year, parts.month - 1, parts.day + deltaDays));
  return formatDateKey(
    dt.getUTCFullYear(),
    dt.getUTCMonth() + 1,
    dt.getUTCDate(),
  );
}

export function isWithinAcademicYear(dateStr: string): boolean {
  return (
    isValidDateStr(dateStr) &&
    dateStr >= ACADEMIC_START_DATE &&
    dateStr <= ACADEMIC_END_DATE
  );
}

export function clampToAcademicYear(dateStr: string): string {
  if (!isValidDateStr(dateStr)) {
    return ACADEMIC_START_DATE;
  }
  if (dateStr < ACADEMIC_START_DATE) {
    return ACADEMIC_START_DATE;
  }
  if (dateStr > ACADEMIC_END_DATE) {
    return ACADEMIC_END_DATE;
  }
  return dateStr;
}

export function getTodayLocalDateStr(): string {
  const now = new Date();
  return formatDateKey(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

export function enumerateDates(startDate: string, endDate: string): string[] {
  if (!isValidDateStr(startDate) || !isValidDateStr(endDate) || startDate > endDate) {
    return [];
  }
  const result: string[] = [];
  let cursor = startDate;
  while (cursor <= endDate && result.length < 400) {
    result.push(cursor);
    cursor = addDays(cursor, 1);
  }
  return result;
}

export function formatDisplayDate(dateStr: string): string {
  const parts = parseDateParts(dateStr);
  if (!parts) {
    return dateStr;
  }
  const wd = WEEKDAY_SHORT[getWeekday(dateStr)];
  const mon = MONTH_SHORT_NAMES[parts.month - 1];
  return `${wd}, ${parts.day} ${mon} ${parts.year}`;
}

export function formatShortDate(dateStr: string): string {
  const parts = parseDateParts(dateStr);
  if (!parts) {
    return dateStr;
  }
  const mon = MONTH_SHORT_NAMES[parts.month - 1];
  return `${mon} ${parts.day}`;
}

export function getMonthTitle(year: number, month: number): string {
  return `${MONTH_NAMES[month - 1]} ${year}`;
}

export function getMonthKey(dateStr: string): string {
  return dateStr.slice(0, 7);
}
