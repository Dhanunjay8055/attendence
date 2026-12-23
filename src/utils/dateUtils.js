import { ACADEMIC_END_DATE, ACADEMIC_START_DATE } from '../constants/attendance';

export { ACADEMIC_END_DATE, ACADEMIC_START_DATE };

const DATE_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;

export const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const WEEKDAY_SINGLE = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
export const WEEKDAY_FULL = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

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
];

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
];

/**
 * Parses a strict YYYY-MM-DD string without timezone shifting.
 * @param {string} dateStr
 * @returns {{ year: number, month: number, day: number } | null}
 */
export function parseDateParts(dateStr) {
  if (typeof dateStr !== 'string') {
    return null;
  }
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

export function isValidDateStr(dateStr) {
  return parseDateParts(dateStr) !== null;
}

export function formatDateKey(year, month, day) {
  const y = String(year).padStart(4, '0');
  const m = String(month).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getDaysInMonth(year, month) {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/**
 * Returns 0 (Sun) through 6 (Sat) using UTC math so local timezones never shift dates.
 * @param {string} dateStr
 * @returns {number}
 */
export function getWeekday(dateStr) {
  const parts = parseDateParts(dateStr);
  if (!parts) {
    return 0;
  }
  return new Date(Date.UTC(parts.year, parts.month - 1, parts.day)).getUTCDay();
}

/**
 * Converts Sun..Sat (0..6) to Mon..Sat (1..6) or null for Sunday.
 * @param {number} weekday
 * @returns {number | null}
 */
export function toAcademicDayOfWeek(weekday) {
  if (weekday === 0) {
    return null;
  }
  return weekday;
}

export function addDays(dateStr, deltaDays) {
  const parts = parseDateParts(dateStr);
  if (!parts) {
    return dateStr;
  }
  const dt = new Date(
    Date.UTC(parts.year, parts.month - 1, parts.day + deltaDays),
  );
  return formatDateKey(
    dt.getUTCFullYear(),
    dt.getUTCMonth() + 1,
    dt.getUTCDate(),
  );
}

export function isWithinAcademicYear(dateStr) {
  return (
    isValidDateStr(dateStr) &&
    dateStr >= ACADEMIC_START_DATE &&
    dateStr <= ACADEMIC_END_DATE
  );
}

export function clampToAcademicYear(dateStr) {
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

export function getTodayLocalDateStr() {
  const now = new Date();
  return formatDateKey(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

export function enumerateDates(startDate, endDate) {
  if (!isValidDateStr(startDate) || !isValidDateStr(endDate) || startDate > endDate) {
    return [];
  }
  const result = [];
  let cursor = startDate;
  while (cursor <= endDate && result.length < 400) {
    result.push(cursor);
    cursor = addDays(cursor, 1);
  }
  return result;
}

export function formatDisplayDate(dateStr) {
  const parts = parseDateParts(dateStr);
  if (!parts) {
    return dateStr;
  }
  const wd = WEEKDAY_SHORT[getWeekday(dateStr)];
  const mon = MONTH_SHORT_NAMES[parts.month - 1];
  return `${wd}, ${parts.day} ${mon} ${parts.year}`;
}

export function formatShortDate(dateStr) {
  const parts = parseDateParts(dateStr);
  if (!parts) {
    return dateStr;
  }
  const mon = MONTH_SHORT_NAMES[parts.month - 1];
  return `${mon} ${parts.day}`;
}

export function getMonthTitle(year, month) {
  return `${MONTH_NAMES[month - 1]} ${year}`;
}

export function getMonthKey(dateStr) {
  return dateStr.slice(0, 7);
}
