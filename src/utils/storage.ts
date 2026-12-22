import { DEFAULT_HOLIDAYS } from '../data/defaultHolidays';
import { DEFAULT_PERIOD_TIMINGS } from '../data/defaultPeriodTimings';
import { DEFAULT_SEMESTERS } from '../data/defaultSemesters';
import type { AttendanceAppState, ThemeMode } from '../types/attendance';
import { isValidDateStr } from './dateUtils';

export const STORAGE_KEY = 'attendance_tracker_v1';

function detectInitialTheme(): ThemeMode {
  if (
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-color-scheme: dark)').matches
  ) {
    return 'dark';
  }
  return 'light';
}

export function createInitialState(): AttendanceAppState {
  return {
    schemaVersion: 1,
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
      targetPercentage: 75,
      condonationPercentage: 65,
      countingMode: 'period',
      odRule: 'present',
      theme: detectInitialTheme(),
      activeSemesterId: DEFAULT_SEMESTERS[0].id,
    },
  };
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function validateAttendanceState(
  raw: unknown,
): { valid: true; state: AttendanceAppState } | { valid: false; error: string } {
  if (!isPlainObject(raw)) {
    return { valid: false, error: 'Backup file root must be a JSON object.' };
  }
  if (raw.schemaVersion !== 1) {
    return {
      valid: false,
      error: 'Unsupported schemaVersion (expected schemaVersion: 1).',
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
      return { valid: false, error: 'Invalid semester structure in backup file.' };
    }
  }

  if (!isPlainObject(raw.dayRecords)) {
    return { valid: false, error: 'Missing or invalid dayRecords object.' };
  }
  if (!Array.isArray(raw.holidays)) {
    return { valid: false, error: 'Missing or invalid holidays array.' };
  }
  if (!isPlainObject(raw.settings)) {
    return { valid: false, error: 'Missing or invalid settings object.' };
  }

  const s = raw.settings;
  if (
    typeof s.targetPercentage !== 'number' ||
    typeof s.condonationPercentage !== 'number' ||
    (s.countingMode !== 'period' && s.countingMode !== 'session') ||
    (s.odRule !== 'present' && s.odRule !== 'excluded') ||
    (s.theme !== 'light' && s.theme !== 'dark') ||
    typeof s.activeSemesterId !== 'string'
  ) {
    return { valid: false, error: 'Invalid settings fields in backup file.' };
  }

  return { valid: true, state: raw as unknown as AttendanceAppState };
}

export function loadStateFromStorage(): AttendanceAppState {
  try {
    const rawText = localStorage.getItem(STORAGE_KEY);
    if (!rawText) {
      return createInitialState();
    }
    const parsed: unknown = JSON.parse(rawText);
    const result = validateAttendanceState(parsed);
    if (result.valid) {
      return result.state;
    }
  } catch {
    // Fall back to clean state if storage is unreadable
  }
  return createInitialState();
}

export function saveStateToStorage(state: AttendanceAppState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota exceptions gracefully
  }
}
