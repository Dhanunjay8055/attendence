import {
  ACADEMIC_END_DATE,
  ACADEMIC_START_DATE,
  enumerateDates,
  formatDateKey,
  getDaysInMonth,
  getWeekday,
  MONTH_NAMES,
  MONTH_SHORT_NAMES,
} from '../utils/dateUtils';

export const ACADEMIC_YEAR_DATES = enumerateDates(
  ACADEMIC_START_DATE,
  ACADEMIC_END_DATE,
);

const RAW_MONTHS = [
  { year: 2026, month: 12 },
  { year: 2027, month: 1 },
  { year: 2027, month: 2 },
  { year: 2027, month: 3 },
  { year: 2027, month: 4 },
  { year: 2027, month: 5 },
  { year: 2027, month: 6 },
  { year: 2027, month: 7 },
  { year: 2027, month: 8 },
  { year: 2027, month: 9 },
  { year: 2027, month: 10 },
  { year: 2027, month: 11 },
];

export const ACADEMIC_MONTHS = RAW_MONTHS.map(({ year, month }) => {
  const daysCount = getDaysInMonth(year, month);
  const firstDate = formatDateKey(year, month, 1);
  const dates = [];
  for (let day = 1; day <= daysCount; day += 1) {
    dates.push(formatDateKey(year, month, day));
  }
  return {
    key: `${year}-${String(month).padStart(2, '0')}`,
    year,
    month,
    label: `${MONTH_NAMES[month - 1]} ${year}`,
    shortLabel: `${MONTH_SHORT_NAMES[month - 1]} '${String(year).slice(2)}`,
    daysCount,
    startWeekday: getWeekday(firstDate),
    dates,
  };
});
