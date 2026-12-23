/**
 * Attendance Tracker v1 — Plain JavaScript Schema & Constants
 * No TypeScript types; runtime guards live in src/utils/storage.js.
 */

export const SCHEMA_VERSION = 1;
export const STORAGE_KEY = 'attendance_tracker_v1';

export const ACADEMIC_START_DATE = '2026-12-01';
export const ACADEMIC_END_DATE = '2027-11-30';

export const ATTENDANCE_STATUS = Object.freeze({
  PRESENT: 'present',
  ABSENT: 'absent',
  CANCELLED: 'cancelled',
  OD: 'od',
  UNMARKED: 'unmarked',
  MIXED: 'mixed',
});

export const DAY_VISUAL_STATUS = Object.freeze({
  PRESENT: 'present',
  MIXED: 'mixed',
  ABSENT: 'absent',
  HOLIDAY: 'holiday',
  UNMARKED: 'unmarked',
});

export const COUNTING_MODE = Object.freeze({
  PERIOD: 'period',
  SESSION: 'session',
});

export const OD_RULE = Object.freeze({
  PRESENT: 'present',
  EXCLUDED: 'excluded',
});

export const ATTENDANCE_ZONE = Object.freeze({
  SAFE: 'safe',
  WARNING: 'warning',
  DANGER: 'danger',
  NONE: 'none',
});

export const BATCH_IDS = Object.freeze(['B1', 'B2']);

export const SUBJECT_CATEGORIES = Object.freeze([
  'Theory',
  'Lab',
  'Training',
  'Project/Activity',
  'MOOC',
]);

export const HOLIDAY_EVENT_TYPES = Object.freeze([
  'holiday',
  'exam',
  'break',
  'event',
]);

export const PERIOD_NUMBERS = Object.freeze([1, 2, 3, 4, 5, 6, 7, 8]);

export const SUBJECT_PALETTE = Object.freeze([
  '#2563eb',
  '#7c3aed',
  '#0891b2',
  '#059669',
  '#d97706',
  '#db2777',
  '#ea580c',
  '#4f46e5',
  '#0d9488',
  '#16a34a',
  '#e11d48',
  '#64748b',
]);

export const NAV_PAGES = Object.freeze({
  DASHBOARD: 'dashboard',
  CALENDAR: 'calendar',
  ANALYTICS: 'analytics',
  SEMESTERS: 'semesters',
  SETTINGS: 'settings',
});

export const DEFAULT_SETTINGS = Object.freeze({
  targetPercentage: 75,
  condonationPercentage: 65,
  countingMode: COUNTING_MODE.PERIOD,
  odRule: OD_RULE.PRESENT,
  theme: 'light',
  activeSemesterId: 'sem-1',
});

/**
 * Runtime schema documentation for localStorage key `attendance_tracker_v1`.
 */
export const SCHEMA_DOCS = Object.freeze({
  schemaVersion: 1,
  storageKey: STORAGE_KEY,
  academicRange: {
    startDate: ACADEMIC_START_DATE,
    endDate: ACADEMIC_END_DATE,
    totalDays: 365,
  },
  entities: {
    periodTimings:
      'Array<{ id, kind: "period" | "break", periodNumber?: 1..8, label, startTime, endTime }>',
    semesters:
      'Array<{ id, name, startDate, endDate, activeBatch: "B1" | "B2", subjects, weeklySchedule }>',
    dayRecords:
      'Record<YYYY-MM-DD, { date, periods, overrides?, extraClasses?, dayHoliday?, note? }>',
    holidays:
      'Array<{ id, name, startDate, endDate, type, countsAsHoliday }>',
    settings:
      '{ targetPercentage, condonationPercentage, countingMode, odRule, theme, activeSemesterId }',
  },
});
