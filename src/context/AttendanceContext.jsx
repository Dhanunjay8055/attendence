import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from 'react';
import {
  ATTENDANCE_STATUS,
  NAV_PAGES,
  STORAGE_KEY,
} from '../constants/attendance';
import { DEFAULT_PERIOD_TIMINGS } from '../data/defaultPeriodTimings';
import { buildDemoDayRecords } from '../data/demoData';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { useToast } from '../hooks/useToast';
import { formatDisplayDate } from '../utils/dateUtils';
import { resolveDay } from '../utils/scheduleResolver';
import {
  createInitialState,
  validateAttendanceState,
} from '../utils/storage';

export const AttendanceContext = createContext(null);

function cloneDayRecord(record) {
  if (!record) {
    return undefined;
  }
  return {
    date: record.date,
    periods: { ...record.periods },
    overrides: record.overrides ? { ...record.overrides } : undefined,
    extraClasses: record.extraClasses
      ? record.extraClasses.map((e) => ({ ...e }))
      : undefined,
    dayHoliday: record.dayHoliday ? { ...record.dayHoliday } : undefined,
    note: record.note,
  };
}

function generateId(prefix) {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now().toString(36)}-${rand}`;
}

function attendanceReducer(state, action) {
  switch (action.type) {
    case 'SET_BLOCK_STATUS': {
      const { date, periods, status, snapshot } = action.payload;
      const existing = state.dayRecords[date] ?? { date, periods: {} };
      const nextPeriods = { ...existing.periods };
      for (const p of periods) {
        if (status === ATTENDANCE_STATUS.UNMARKED) {
          delete nextPeriods[p];
        } else {
          nextPeriods[p] = {
            status,
            subjectId: snapshot.subjectId,
            subjectCode: snapshot.subjectCode,
            subjectName: snapshot.subjectName,
            category: snapshot.category,
            color: snapshot.color,
          };
        }
      }
      return {
        ...state,
        dayRecords: {
          ...state.dayRecords,
          [date]: { ...existing, periods: nextPeriods },
        },
      };
    }

    case 'MARK_ALL_DAY': {
      const { date, status, blocks } = action.payload;
      const existing = state.dayRecords[date] ?? { date, periods: {} };
      const nextPeriods = { ...existing.periods };
      for (const block of blocks) {
        for (const p of block.periodNumbers) {
          nextPeriods[p] = {
            status,
            subjectId: block.subjectId,
            subjectCode: block.subjectCode,
            subjectName: block.subjectName,
            category: block.category,
            color: block.color,
          };
        }
      }
      const nextExtra = (existing.extraClasses ?? []).map((item) => ({
        ...item,
        status,
      }));
      return {
        ...state,
        dayRecords: {
          ...state.dayRecords,
          [date]: {
            ...existing,
            periods: nextPeriods,
            extraClasses:
              nextExtra.length > 0 ? nextExtra : existing.extraClasses,
          },
        },
      };
    }

    case 'TOGGLE_DAY_HOLIDAY': {
      const { date, isHoliday, reason } = action.payload;
      const existing = state.dayRecords[date] ?? { date, periods: {} };
      return {
        ...state,
        dayRecords: {
          ...state.dayRecords,
          [date]: {
            ...existing,
            dayHoliday: {
              isHoliday,
              reason: reason?.trim() || (isHoliday ? 'Holiday' : undefined),
            },
          },
        },
      };
    }

    case 'CLEAR_DAY_ATTENDANCE': {
      const nextRecords = { ...state.dayRecords };
      delete nextRecords[action.payload.date];
      return { ...state, dayRecords: nextRecords };
    }

    case 'RESTORE_DAY_RECORD': {
      const { date, previousRecord } = action.payload;
      const nextRecords = { ...state.dayRecords };
      if (previousRecord) {
        nextRecords[date] = previousRecord;
      } else {
        delete nextRecords[date];
      }
      return { ...state, dayRecords: nextRecords };
    }

    case 'SET_DAY_NOTE': {
      const { date, note } = action.payload;
      const existing = state.dayRecords[date] ?? { date, periods: {} };
      return {
        ...state,
        dayRecords: {
          ...state.dayRecords,
          [date]: { ...existing, note },
        },
      };
    }

    case 'SET_PERIOD_OVERRIDE': {
      const { date, period, override } = action.payload;
      const existing = state.dayRecords[date] ?? { date, periods: {} };
      const nextOverrides = { ...(existing.overrides ?? {}) };
      if (override === null) {
        delete nextOverrides[period];
      } else {
        nextOverrides[period] = override;
      }
      return {
        ...state,
        dayRecords: {
          ...state.dayRecords,
          [date]: {
            ...existing,
            overrides:
              Object.keys(nextOverrides).length > 0
                ? nextOverrides
                : undefined,
          },
        },
      };
    }

    case 'ADD_EXTRA_CLASS': {
      const { date, extra } = action.payload;
      const existing = state.dayRecords[date] ?? { date, periods: {} };
      return {
        ...state,
        dayRecords: {
          ...state.dayRecords,
          [date]: {
            ...existing,
            extraClasses: [...(existing.extraClasses ?? []), extra],
          },
        },
      };
    }

    case 'UPDATE_EXTRA_CLASS_STATUS': {
      const { date, extraId, status } = action.payload;
      const existing = state.dayRecords[date];
      if (!existing?.extraClasses) {
        return state;
      }
      return {
        ...state,
        dayRecords: {
          ...state.dayRecords,
          [date]: {
            ...existing,
            extraClasses: existing.extraClasses.map((ex) =>
              ex.id === extraId ? { ...ex, status } : ex,
            ),
          },
        },
      };
    }

    case 'REMOVE_EXTRA_CLASS': {
      const { date, extraId } = action.payload;
      const existing = state.dayRecords[date];
      if (!existing?.extraClasses) {
        return state;
      }
      return {
        ...state,
        dayRecords: {
          ...state.dayRecords,
          [date]: {
            ...existing,
            extraClasses: existing.extraClasses.filter(
              (ex) => ex.id !== extraId,
            ),
          },
        },
      };
    }

    case 'UPDATE_SETTINGS':
      return {
        ...state,
        settings: { ...state.settings, ...action.payload },
      };

    case 'UPDATE_PERIOD_TIMINGS':
      return {
        ...state,
        periodTimings: action.payload,
      };

    case 'RESET_PERIOD_TIMINGS':
      return {
        ...state,
        periodTimings: DEFAULT_PERIOD_TIMINGS.map((p) => ({ ...p })),
      };

    case 'SET_SEMESTER_BATCH': {
      const { semesterId, batch } = action.payload;
      return {
        ...state,
        semesters: state.semesters.map((sem) =>
          sem.id === semesterId ? { ...sem, activeBatch: batch } : sem,
        ),
      };
    }

    case 'ADD_SEMESTER':
      return {
        ...state,
        semesters: [...state.semesters, action.payload],
      };

    case 'UPDATE_SEMESTER': {
      const { semesterId, patch } = action.payload;
      return {
        ...state,
        semesters: state.semesters.map((sem) =>
          sem.id === semesterId ? { ...sem, ...patch } : sem,
        ),
      };
    }

    case 'CLONE_STRUCTURE_INTO_SEMESTER': {
      const {
        targetSemesterId,
        clonedSubjects,
        clonedSchedule,
        replaceSchedule,
      } = action.payload;
      return {
        ...state,
        semesters: state.semesters.map((sem) =>
          sem.id === targetSemesterId
            ? {
                ...sem,
                subjects: clonedSubjects,
                weeklySchedule: replaceSchedule
                  ? clonedSchedule
                  : sem.weeklySchedule,
              }
            : sem,
        ),
      };
    }

    case 'DELETE_SEMESTER': {
      if (state.semesters.length <= 1) {
        return state;
      }
      const nextSemesters = state.semesters.filter(
        (s) => s.id !== action.payload.semesterId,
      );
      const nextActiveId =
        state.settings.activeSemesterId === action.payload.semesterId
          ? nextSemesters[0].id
          : state.settings.activeSemesterId;
      return {
        ...state,
        semesters: nextSemesters,
        settings: { ...state.settings, activeSemesterId: nextActiveId },
      };
    }

    case 'UPSERT_SUBJECT': {
      const { semesterId, subject } = action.payload;
      return {
        ...state,
        semesters: state.semesters.map((sem) => {
          if (sem.id !== semesterId) {
            return sem;
          }
          const exists = sem.subjects.some((s) => s.id === subject.id);
          return {
            ...sem,
            subjects: exists
              ? sem.subjects.map((s) => (s.id === subject.id ? subject : s))
              : [...sem.subjects, subject],
          };
        }),
      };
    }

    case 'DELETE_SUBJECT': {
      const { semesterId, subjectId } = action.payload;
      return {
        ...state,
        semesters: state.semesters.map((sem) => {
          if (sem.id !== semesterId) {
            return sem;
          }
          return {
            ...sem,
            subjects: sem.subjects.filter((s) => s.id !== subjectId),
            weeklySchedule: sem.weeklySchedule.filter((entry) => {
              if (entry.subjectId === subjectId) {
                return false;
              }
              if (
                entry.batchSplit &&
                entry.batchSplit.B1 === subjectId &&
                entry.batchSplit.B2 === subjectId
              ) {
                return false;
              }
              return true;
            }),
          };
        }),
      };
    }

    case 'UPSERT_TIMETABLE_ENTRY': {
      const { semesterId, entry } = action.payload;
      return {
        ...state,
        semesters: state.semesters.map((sem) => {
          if (sem.id !== semesterId) {
            return sem;
          }
          const exists = sem.weeklySchedule.some((e) => e.id === entry.id);
          return {
            ...sem,
            weeklySchedule: exists
              ? sem.weeklySchedule.map((e) => (e.id === entry.id ? entry : e))
              : [...sem.weeklySchedule, entry],
          };
        }),
      };
    }

    case 'DELETE_TIMETABLE_ENTRY': {
      const { semesterId, entryId } = action.payload;
      return {
        ...state,
        semesters: state.semesters.map((sem) =>
          sem.id === semesterId
            ? {
                ...sem,
                weeklySchedule: sem.weeklySchedule.filter(
                  (e) => e.id !== entryId,
                ),
              }
            : sem,
        ),
      };
    }

    case 'SWAP_ALL_BATCH_SPLITS': {
      const { semesterId } = action.payload;
      return {
        ...state,
        semesters: state.semesters.map((sem) => {
          if (sem.id !== semesterId) {
            return sem;
          }
          const swappedSchedule = sem.weeklySchedule.map((entry) => {
            if (entry.batchSplit) {
              return {
                ...entry,
                batchSplit: {
                  B1: entry.batchSplit.B2,
                  B2: entry.batchSplit.B1,
                },
                batchRooms: entry.batchRooms
                  ? { B1: entry.batchRooms.B2, B2: entry.batchRooms.B1 }
                  : undefined,
              };
            }
            if (entry.batchScope === 'B1') {
              return { ...entry, batchScope: 'B2' };
            }
            if (entry.batchScope === 'B2') {
              return { ...entry, batchScope: 'B1' };
            }
            return entry;
          });
          return { ...sem, weeklySchedule: swappedSchedule };
        }),
      };
    }

    case 'SWAP_SLOT_BATCH_SPLIT': {
      const { semesterId, dayOfWeek, startPeriod, endPeriod } =
        action.payload;
      return {
        ...state,
        semesters: state.semesters.map((sem) => {
          if (sem.id !== semesterId) {
            return sem;
          }
          const swappedSchedule = sem.weeklySchedule.map((entry) => {
            if (entry.dayOfWeek !== dayOfWeek) {
              return entry;
            }
            const entryEnd = entry.startPeriod + entry.periodSpan - 1;
            const overlaps =
              entry.startPeriod <= endPeriod && entryEnd >= startPeriod;
            if (!overlaps) {
              return entry;
            }
            if (entry.batchSplit) {
              return {
                ...entry,
                batchSplit: {
                  B1: entry.batchSplit.B2,
                  B2: entry.batchSplit.B1,
                },
                batchRooms: entry.batchRooms
                  ? { B1: entry.batchRooms.B2, B2: entry.batchRooms.B1 }
                  : undefined,
              };
            }
            if (entry.batchScope === 'B1') {
              return { ...entry, batchScope: 'B2' };
            }
            if (entry.batchScope === 'B2') {
              return { ...entry, batchScope: 'B1' };
            }
            return entry;
          });
          return { ...sem, weeklySchedule: swappedSchedule };
        }),
      };
    }

    case 'ADD_HOLIDAY':
      return {
        ...state,
        holidays: [...state.holidays, action.payload],
      };

    case 'UPDATE_HOLIDAY': {
      const { id, patch } = action.payload;
      return {
        ...state,
        holidays: state.holidays.map((h) =>
          h.id === id ? { ...h, ...patch } : h,
        ),
      };
    }

    case 'DELETE_HOLIDAY':
      return {
        ...state,
        holidays: state.holidays.filter((h) => h.id !== action.payload.id),
      };

    case 'ADD_HOLIDAY_ITEMS':
      return {
        ...state,
        holidays: [...state.holidays, ...action.payload],
      };

    case 'IMPORT_STATE':
      return action.payload;

    case 'LOAD_DEMO_DATA':
      return {
        ...state,
        dayRecords: buildDemoDayRecords(state),
      };

    case 'RESET_ALL_DATA':
      return createInitialState();

    default:
      return state;
  }
}

export function AttendanceStoreProvider({ children }) {
  const [persistedState, setPersistedState] = useLocalStorage(
    STORAGE_KEY,
    createInitialState,
    validateAttendanceState,
  );
  const [state, dispatch] = useReducer(attendanceReducer, persistedState);

  const [activeNav, setActiveNav] = useState(NAV_PAGES.DASHBOARD);
  const [scopeFilter, setScopeFilter] = useState('active_semester');
  const [selectedDrawerDate, setSelectedDrawerDate] = useState(null);
  const { toasts, pushToast, dismissToast } = useToast(6500);

  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    setPersistedState(state);
  }, [state, setPersistedState]);

  useEffect(() => {
    const root = document.documentElement;
    if (state.settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state.settings.theme]);

  const activeSemester = useMemo(() => {
    return (
      state.semesters.find((s) => s.id === state.settings.activeSemesterId) ??
      state.semesters[0]
    );
  }, [state.semesters, state.settings.activeSemesterId]);

  const undoToast = useCallback(
    (id) => {
      const found = toasts.find((t) => t.id === id);
      if (!found) {
        return;
      }
      dispatch({
        type: 'RESTORE_DAY_RECORD',
        payload: { date: found.date, previousRecord: found.previousRecord },
      });
      dismissToast(id);
    },
    [dismissToast, toasts],
  );

  const openDayDrawer = useCallback((date) => {
    setSelectedDrawerDate(date);
  }, []);

  const closeDayDrawer = useCallback(() => {
    setSelectedDrawerDate(null);
  }, []);

  const setBlockStatus = useCallback((date, periods, status, snapshot) => {
    dispatch({
      type: 'SET_BLOCK_STATUS',
      payload: { date, periods, status, snapshot },
    });
  }, []);

  const markAllDay = useCallback(
    (date, status) => {
      const current = stateRef.current;
      const snapshotPrev = cloneDayRecord(current.dayRecords[date]);
      const resolved = resolveDay({
        date,
        semesters: current.semesters,
        periodTimings: current.periodTimings,
        holidays: current.holidays,
        dayRecords: current.dayRecords,
        countingMode: current.settings.countingMode,
        odRule: current.settings.odRule,
        preferredSemesterId: current.settings.activeSemesterId,
      });

      let totalChanged = 0;
      for (const block of resolved.blocks) {
        totalChanged += block.periodNumbers.length;
      }
      totalChanged += (current.dayRecords[date]?.extraClasses ?? []).length;

      if (totalChanged === 0) {
        return;
      }

      dispatch({
        type: 'MARK_ALL_DAY',
        payload: { date, status, blocks: resolved.blocks },
      });

      const label =
        status === ATTENDANCE_STATUS.PRESENT ? 'Present' : 'Absent';
      pushToast({
        date,
        message: `Marked all (${totalChanged}) ${label} for ${formatDisplayDate(date)}`,
        previousRecord: cloneDayRecord(snapshotPrev),
      });
    },
    [pushToast],
  );

  const toggleDayHoliday = useCallback(
    (date, isHoliday, reason) => {
      const snapshotPrev = cloneDayRecord(stateRef.current.dayRecords[date]);
      dispatch({
        type: 'TOGGLE_DAY_HOLIDAY',
        payload: { date, isHoliday, reason },
      });
      pushToast({
        date,
        message: isHoliday
          ? `Marked ${formatDisplayDate(date)} as Holiday`
          : `Restored classes on ${formatDisplayDate(date)}`,
        previousRecord: cloneDayRecord(snapshotPrev),
      });
    },
    [pushToast],
  );

  const clearDayAttendance = useCallback(
    (date) => {
      const snapshotPrev = cloneDayRecord(stateRef.current.dayRecords[date]);
      dispatch({
        type: 'CLEAR_DAY_ATTENDANCE',
        payload: { date },
      });
      pushToast({
        date,
        message: `Cleared day records for ${formatDisplayDate(date)}`,
        previousRecord: cloneDayRecord(snapshotPrev),
      });
    },
    [pushToast],
  );

  const setDayNote = useCallback((date, note) => {
    dispatch({ type: 'SET_DAY_NOTE', payload: { date, note } });
  }, []);

  const setPeriodOverride = useCallback((date, period, override) => {
    dispatch({
      type: 'SET_PERIOD_OVERRIDE',
      payload: { date, period, override },
    });
  }, []);

  const addExtraClass = useCallback((date, item) => {
    dispatch({
      type: 'ADD_EXTRA_CLASS',
      payload: { date, extra: { ...item, id: generateId('extra') } },
    });
  }, []);

  const updateExtraClassStatus = useCallback((date, extraId, status) => {
    dispatch({
      type: 'UPDATE_EXTRA_CLASS_STATUS',
      payload: { date, extraId, status },
    });
  }, []);

  const removeExtraClass = useCallback((date, extraId) => {
    dispatch({
      type: 'REMOVE_EXTRA_CLASS',
      payload: { date, extraId },
    });
  }, []);

  const updateSettings = useCallback((patch) => {
    dispatch({ type: 'UPDATE_SETTINGS', payload: patch });
  }, []);

  const updatePeriodTimings = useCallback((timings) => {
    dispatch({ type: 'UPDATE_PERIOD_TIMINGS', payload: timings });
  }, []);

  const resetPeriodTimingsToDefault = useCallback(() => {
    dispatch({ type: 'RESET_PERIOD_TIMINGS' });
  }, []);

  const setSemesterBatch = useCallback((semesterId, batch) => {
    dispatch({ type: 'SET_SEMESTER_BATCH', payload: { semesterId, batch } });
  }, []);

  const addSemester = useCallback((sem) => {
    const newId = generateId('sem');
    dispatch({ type: 'ADD_SEMESTER', payload: { ...sem, id: newId } });
    return newId;
  }, []);

  const updateSemester = useCallback((semesterId, patch) => {
    dispatch({ type: 'UPDATE_SEMESTER', payload: { semesterId, patch } });
  }, []);

  const duplicateSemester = useCallback((sourceSemesterId) => {
    const source = stateRef.current.semesters.find(
      (s) => s.id === sourceSemesterId,
    );
    if (!source) {
      return null;
    }
    const newId = generateId('sem');
    const subjectIdMap = new Map();
    const clonedSubjects = source.subjects.map((sub) => {
      const clonedSubId = generateId('sub');
      subjectIdMap.set(sub.id, clonedSubId);
      return { ...sub, id: clonedSubId };
    });
    const clonedSchedule = source.weeklySchedule.map((entry) => ({
      ...entry,
      id: generateId('tt'),
      subjectId: entry.subjectId
        ? subjectIdMap.get(entry.subjectId) ?? entry.subjectId
        : undefined,
      batchSplit: entry.batchSplit
        ? {
            B1: subjectIdMap.get(entry.batchSplit.B1) ?? entry.batchSplit.B1,
            B2: subjectIdMap.get(entry.batchSplit.B2) ?? entry.batchSplit.B2,
          }
        : undefined,
      batchRooms: entry.batchRooms ? { ...entry.batchRooms } : undefined,
    }));
    dispatch({
      type: 'ADD_SEMESTER',
      payload: {
        ...source,
        id: newId,
        name: `${source.name} (Copy)`,
        subjects: clonedSubjects,
        weeklySchedule: clonedSchedule,
      },
    });
    return newId;
  }, []);

  const cloneStructureIntoSemester = useCallback(
    (sourceSemesterId, targetSemesterId, mode) => {
      const source = stateRef.current.semesters.find(
        (s) => s.id === sourceSemesterId,
      );
      if (!source) {
        return;
      }
      const subjectIdMap = new Map();
      const clonedSubjects = source.subjects.map((sub) => {
        const newSubId = generateId('sub');
        subjectIdMap.set(sub.id, newSubId);
        return { ...sub, id: newSubId };
      });
      const replaceSchedule = mode === 'subjects_and_timetable';
      const clonedSchedule = replaceSchedule
        ? source.weeklySchedule.map((entry) => ({
            ...entry,
            id: generateId('tt'),
            subjectId: entry.subjectId
              ? subjectIdMap.get(entry.subjectId) ?? entry.subjectId
              : undefined,
            batchSplit: entry.batchSplit
              ? {
                  B1:
                    subjectIdMap.get(entry.batchSplit.B1) ??
                    entry.batchSplit.B1,
                  B2:
                    subjectIdMap.get(entry.batchSplit.B2) ??
                    entry.batchSplit.B2,
                }
              : undefined,
            batchRooms: entry.batchRooms ? { ...entry.batchRooms } : undefined,
          }))
        : [];

      dispatch({
        type: 'CLONE_STRUCTURE_INTO_SEMESTER',
        payload: {
          targetSemesterId,
          clonedSubjects,
          clonedSchedule,
          replaceSchedule,
        },
      });
    },
    [],
  );

  const deleteSemester = useCallback((semesterId) => {
    dispatch({ type: 'DELETE_SEMESTER', payload: { semesterId } });
  }, []);

  const upsertSubject = useCallback((semesterId, subject) => {
    dispatch({ type: 'UPSERT_SUBJECT', payload: { semesterId, subject } });
  }, []);

  const deleteSubject = useCallback((semesterId, subjectId) => {
    dispatch({ type: 'DELETE_SUBJECT', payload: { semesterId, subjectId } });
  }, []);

  const upsertTimetableEntry = useCallback((semesterId, entry) => {
    dispatch({
      type: 'UPSERT_TIMETABLE_ENTRY',
      payload: { semesterId, entry },
    });
  }, []);

  const deleteTimetableEntry = useCallback((semesterId, entryId) => {
    dispatch({
      type: 'DELETE_TIMETABLE_ENTRY',
      payload: { semesterId, entryId },
    });
  }, []);

  const swapAllBatchSplits = useCallback((semesterId) => {
    dispatch({ type: 'SWAP_ALL_BATCH_SPLITS', payload: { semesterId } });
  }, []);

  const swapSlotBatchSplit = useCallback(
    (semesterId, dayOfWeek, startPeriod, endPeriod) => {
      dispatch({
        type: 'SWAP_SLOT_BATCH_SPLIT',
        payload: { semesterId, dayOfWeek, startPeriod, endPeriod },
      });
    },
    [],
  );

  const addHoliday = useCallback((holiday) => {
    dispatch({
      type: 'ADD_HOLIDAY',
      payload: { ...holiday, id: generateId('hol') },
    });
  }, []);

  const updateHoliday = useCallback((id, patch) => {
    dispatch({ type: 'UPDATE_HOLIDAY', payload: { id, patch } });
  }, []);

  const deleteHoliday = useCallback((id) => {
    dispatch({ type: 'DELETE_HOLIDAY', payload: { id } });
  }, []);

  const addHolidayPresets = useCallback((presets) => {
    const existingKeys = new Set(
      stateRef.current.holidays.map(
        (h) => `${h.startDate}::${h.endDate}::${h.name}`,
      ),
    );
    const toAdd = [];
    for (const p of presets) {
      const key = `${p.startDate}::${p.endDate}::${p.name}`;
      if (!existingKeys.has(key)) {
        toAdd.push({ ...p, id: generateId('hol') });
      }
    }
    if (toAdd.length === 0) {
      return 0;
    }
    dispatch({ type: 'ADD_HOLIDAY_ITEMS', payload: toAdd });
    return toAdd.length;
  }, []);

  const importState = useCallback((nextState) => {
    dispatch({ type: 'IMPORT_STATE', payload: nextState });
  }, []);

  const loadDemoData = useCallback(() => {
    dispatch({ type: 'LOAD_DEMO_DATA' });
  }, []);

  const resetAllData = useCallback(() => {
    dispatch({ type: 'RESET_ALL_DATA' });
  }, []);

  const value = useMemo(
    () => ({
      state,
      activeSemester,
      activeNav,
      setActiveNav,
      scopeFilter,
      setScopeFilter,
      selectedDrawerDate,
      openDayDrawer,
      closeDayDrawer,
      toasts,
      dismissToast,
      undoToast,
      setBlockStatus,
      markAllDay,
      toggleDayHoliday,
      clearDayAttendance,
      setDayNote,
      setPeriodOverride,
      addExtraClass,
      updateExtraClassStatus,
      removeExtraClass,
      updateSettings,
      updatePeriodTimings,
      resetPeriodTimingsToDefault,
      setSemesterBatch,
      addSemester,
      updateSemester,
      duplicateSemester,
      cloneStructureIntoSemester,
      deleteSemester,
      upsertSubject,
      deleteSubject,
      upsertTimetableEntry,
      deleteTimetableEntry,
      swapAllBatchSplits,
      swapSlotBatchSplit,
      addHoliday,
      updateHoliday,
      deleteHoliday,
      addHolidayPresets,
      importState,
      loadDemoData,
      resetAllData,
    }),
    [
      state,
      activeSemester,
      activeNav,
      scopeFilter,
      selectedDrawerDate,
      openDayDrawer,
      closeDayDrawer,
      toasts,
      dismissToast,
      undoToast,
      setBlockStatus,
      markAllDay,
      toggleDayHoliday,
      clearDayAttendance,
      setDayNote,
      setPeriodOverride,
      addExtraClass,
      updateExtraClassStatus,
      removeExtraClass,
      updateSettings,
      updatePeriodTimings,
      resetPeriodTimingsToDefault,
      setSemesterBatch,
      addSemester,
      updateSemester,
      duplicateSemester,
      cloneStructureIntoSemester,
      deleteSemester,
      upsertSubject,
      deleteSubject,
      upsertTimetableEntry,
      deleteTimetableEntry,
      swapAllBatchSplits,
      swapSlotBatchSplit,
      addHoliday,
      updateHoliday,
      deleteHoliday,
      addHolidayPresets,
      importState,
      loadDemoData,
      resetAllData,
    ],
  );

  return (
    <AttendanceContext.Provider value={value}>
      {children}
    </AttendanceContext.Provider>
  );
}
