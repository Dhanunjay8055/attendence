import {
  DEFAULT_SETTINGS,
  SCHEMA_VERSION,
  STORAGE_KEY,
  SUBJECT_CATEGORIES,
} from '../constants/attendance';
import { DEFAULT_HOLIDAYS } from '../data/defaultHolidays';
import { DEFAULT_PERIOD_TIMINGS } from '../data/defaultPeriodTimings';
import { DEFAULT_SEMESTERS } from '../data/defaultSemesters';
import { isValidDateStr } from './dateUtils';

export { STORAGE_KEY };

function detectInitialTheme() {
  if (
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-color-scheme: dark)').matches
  ) {
    return 'dark';
  }
  return 'light';
}

export function createInitialState() {
  return {
    schemaVersion: SCHEMA_VERSION,
    periodTimings: DEFAULT_PERIOD_TIMINGS.map((p) => ({ ...p })),
    semesters: DEFAULT_SEMESTERS.map((s) => ({
      ...s,
      subjects: s.subjects.map((sub) => ({ ...sub })),
      weeklySchedule: s.weeklySchedule.map((entry) => ({
        ...entry,
        batchSplit: entry.batchSplit ? { ...entry.batchSplit } : undefined,
        batchRooms: entry.batchRooms ? { ...entry.batchRooms } : undefined,
      })),
    })),
    dayRecords: {},
    holidays: DEFAULT_HOLIDAYS.map((h) => ({ ...h })),
    settings: {
      ...DEFAULT_SETTINGS,
      theme: detectInitialTheme(),
      activeSemesterId: DEFAULT_SEMESTERS[0].id,
    },
  };
}

function isPlainObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Runtime schema validator for JSON backups and localStorage payloads.
 * @param {unknown} raw
 * @returns {{ valid: true, state: object } | { valid: false, error: string }}
 */
export function validateAttendanceState(raw) {
  if (!isPlainObject(raw)) {
    return { valid: false, error: 'Backup file root must be a JSON object.' };
  }
  if (raw.schemaVersion !== SCHEMA_VERSION) {
    return {
      valid: false,
      error: `Unsupported schemaVersion (expected schemaVersion: ${SCHEMA_VERSION}).`,
    };
  }
  if (!Array.isArray(raw.periodTimings) || raw.periodTimings.length === 0) {
    return { valid: false, error: 'Missing or invalid periodTimings array.' };
  }
  for (const pt of raw.periodTimings) {
    if (
      !isPlainObject(pt) ||
      typeof pt.id !== 'string' ||
      typeof pt.label !== 'string' ||
      typeof pt.startTime !== 'string' ||
      typeof pt.endTime !== 'string' ||
      (pt.kind !== 'period' && pt.kind !== 'break')
    ) {
      return { valid: false, error: 'Invalid entry inside periodTimings.' };
    }
    if (
      pt.kind === 'period' &&
      (typeof pt.periodNumber !== 'number' ||
        pt.periodNumber < 1 ||
        pt.periodNumber > 8)
    ) {
      return {
        valid: false,
        error: 'Each period slot must specify periodNumber 1..8.',
      };
    }
  }

  if (!Array.isArray(raw.semesters) || raw.semesters.length === 0) {
    return { valid: false, error: 'At least one semester is required.' };
  }
  for (const sem of raw.semesters) {
    if (
      !isPlainObject(sem) ||
      typeof sem.id !== 'string' ||
      typeof sem.name !== 'string' ||
      typeof sem.startDate !== 'string' ||
      typeof sem.endDate !== 'string' ||
      !isValidDateStr(sem.startDate) ||
      !isValidDateStr(sem.endDate) ||
      (sem.activeBatch !== 'B1' && sem.activeBatch !== 'B2') ||
      !Array.isArray(sem.subjects) ||
      !Array.isArray(sem.weeklySchedule)
    ) {
      return {
        valid: false,
        error: 'Invalid semester structure in backup file.',
      };
    }

    for (const sub of sem.subjects) {
      if (
        !isPlainObject(sub) ||
        typeof sub.id !== 'string' ||
        typeof sub.code !== 'string' ||
        typeof sub.name !== 'string' ||
        !SUBJECT_CATEGORIES.includes(sub.category) ||
        typeof sub.color !== 'string' ||
        typeof sub.trackInStats !== 'boolean'
      ) {
        return {
          valid: false,
          error: `Invalid subject entry in semester "${sem.name}".`,
        };
      }
    }

    for (const entry of sem.weeklySchedule) {
      if (
        !isPlainObject(entry) ||
        typeof entry.id !== 'string' ||
        typeof entry.dayOfWeek !== 'number' ||
        entry.dayOfWeek < 1 ||
        entry.dayOfWeek > 6 ||
        typeof entry.startPeriod !== 'number' ||
        entry.startPeriod < 1 ||
        entry.startPeriod > 8 ||
        typeof entry.periodSpan !== 'number' ||
        entry.periodSpan < 1
      ) {
        return {
          valid: false,
          error: `Invalid timetable entry in semester "${sem.name}".`,
        };
      }
    }
  }

  if (!isPlainObject(raw.dayRecords)) {
    return { valid: false, error: 'Missing or invalid dayRecords object.' };
  }
  for (const [dateKey, rec] of Object.entries(raw.dayRecords)) {
    if (
      !isValidDateStr(dateKey) ||
      !isPlainObject(rec) ||
      !isPlainObject(rec.periods)
    ) {
      return {
        valid: false,
        error: `Invalid dayRecords entry for date "${dateKey}".`,
      };
    }
  }

  if (!Array.isArray(raw.holidays)) {
    return { valid: false, error: 'Missing or invalid holidays array.' };
  }
  for (const hol of raw.holidays) {
    if (
      !isPlainObject(hol) ||
      typeof hol.id !== 'string' ||
      typeof hol.name !== 'string' ||
      !isValidDateStr(hol.startDate) ||
      !isValidDateStr(hol.endDate) ||
      typeof hol.countsAsHoliday !== 'boolean'
    ) {
      return { valid: false, error: 'Invalid holiday entry in backup file.' };
    }
  }

  if (!isPlainObject(raw.settings)) {
    return { valid: false, error: 'Missing or invalid settings object.' };
  }

  const s = raw.settings;
  if (
    typeof s.targetPercentage !== 'number' ||
    !Number.isFinite(s.targetPercentage) ||
    s.targetPercentage < 1 ||
    s.targetPercentage > 100 ||
    typeof s.condonationPercentage !== 'number' ||
    !Number.isFinite(s.condonationPercentage) ||
    s.condonationPercentage < 0 ||
    s.condonationPercentage > 99 ||
    (s.countingMode !== 'period' && s.countingMode !== 'session') ||
    (s.odRule !== 'present' && s.odRule !== 'excluded') ||
    (s.theme !== 'light' && s.theme !== 'dark') ||
    typeof s.activeSemesterId !== 'string'
  ) {
    return { valid: false, error: 'Invalid settings fields in backup file.' };
  }

  return { valid: true, state: raw };
}

export function loadStateFromStorage() {
  try {
    const rawText = localStorage.getItem(STORAGE_KEY);
    if (!rawText) {
      return createInitialState();
    }
    const parsed = JSON.parse(rawText);
    const result = validateAttendanceState(parsed);
    if (result.valid) {
      return result.state;
    }
  } catch {
    // Fall back to clean initial state if storage is corrupt or unavailable
  }
  return createInitialState();
}

export function saveStateToStorage(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}
