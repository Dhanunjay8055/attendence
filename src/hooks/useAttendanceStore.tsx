import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { DEFAULT_PERIOD_TIMINGS } from '../data/defaultPeriodTimings';
import { buildDemoDayRecords } from '../data/demoData';
import type {
  AppSettings,
  AttendanceAppState,
  AttendanceStatus,
  BatchId,
  DayOfWeek,
  DayRecord,
  ExtraClassItem,
  HolidayEvent,
  NavPage,
  PeriodNumber,
  PeriodOverride,
  PeriodTiming,
  ScopeFilter,
  Semester,
  SlotMark,
  Subject,
  SubjectCategory,
  TimetableEntry,
  UndoToastItem,
} from '../types/attendance';
import { formatDisplayDate } from '../utils/dateUtils';
import { resolveDay } from '../utils/scheduleResolver';
import {
  createInitialState,
  loadStateFromStorage,
  saveStateToStorage,
} from '../utils/storage';

function cloneDayRecord(record: DayRecord | undefined): DayRecord | undefined {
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

function generateId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now().toString(36)}-${rand}`;
}

export interface SlotSnapshot {
  subjectId?: string;
  subjectCode: string;
  subjectName: string;
  category: SubjectCategory;
  color: string;
}

interface AttendanceStoreContextValue {
  state: AttendanceAppState;
  activeSemester: Semester;
  activeNav: NavPage;
  setActiveNav: (page: NavPage) => void;
  scopeFilter: ScopeFilter;
  setScopeFilter: (scope: ScopeFilter) => void;
  selectedDrawerDate: string | null;
  openDayDrawer: (date: string) => void;
  closeDayDrawer: () => void;
  toasts: UndoToastItem[];
  dismissToast: (id: string) => void;
  undoToast: (id: string) => void;
  setBlockStatus: (
    date: string,
    periods: PeriodNumber[],
    status: AttendanceStatus,
    snapshot: SlotSnapshot,
  ) => void;
  markAllDay: (date: string, status: 'present' | 'absent') => void;
  toggleDayHoliday: (date: string, isHoliday: boolean, reason?: string) => void;
  clearDayAttendance: (date: string) => void;
  setDayNote: (date: string, note: string) => void;
  setPeriodOverride: (
    date: string,
    period: PeriodNumber,
    override: PeriodOverride | null,
  ) => void;
  addExtraClass: (date: string, item: Omit<ExtraClassItem, 'id'>) => void;
  updateExtraClassStatus: (
    date: string,
    extraId: string,
    status: AttendanceStatus,
  ) => void;
  removeExtraClass: (date: string, extraId: string) => void;
  updateSettings: (patch: Partial<AppSettings>) => void;
  updatePeriodTimings: (timings: PeriodTiming[]) => void;
  resetPeriodTimingsToDefault: () => void;
  setSemesterBatch: (semesterId: string, batch: BatchId) => void;
  addSemester: (sem: Omit<Semester, 'id'>) => string;
  updateSemester: (
    semesterId: string,
    patch: Partial<Omit<Semester, 'id'>>,
  ) => void;
  duplicateSemester: (sourceSemesterId: string) => string | null;
  cloneStructureIntoSemester: (
    sourceSemesterId: string,
    targetSemesterId: string,
    mode: 'subjects_only' | 'subjects_and_timetable',
  ) => void;
  deleteSemester: (semesterId: string) => void;
  upsertSubject: (semesterId: string, subject: Subject) => void;
  deleteSubject: (semesterId: string, subjectId: string) => void;
  upsertTimetableEntry: (semesterId: string, entry: TimetableEntry) => void;
  deleteTimetableEntry: (semesterId: string, entryId: string) => void;
  swapAllBatchSplits: (semesterId: string) => void;
  swapSlotBatchSplit: (
    semesterId: string,
    dayOfWeek: DayOfWeek,
    startPeriod: PeriodNumber,
    endPeriod: PeriodNumber,
  ) => void;
  addHoliday: (holiday: Omit<HolidayEvent, 'id'>) => void;
  updateHoliday: (
    id: string,
    patch: Partial<Omit<HolidayEvent, 'id'>>,
  ) => void;
  deleteHoliday: (id: string) => void;
  addHolidayPresets: (presets: Omit<HolidayEvent, 'id'>[]) => number;
  importState: (nextState: AttendanceAppState) => void;
  loadDemoData: () => void;
  resetAllData: () => void;
}

const AttendanceStoreContext = createContext<AttendanceStoreContextValue | null>(
  null,
);

export function AttendanceStoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AttendanceAppState>(() =>
    loadStateFromStorage(),
  );
  const [activeNav, setActiveNav] = useState<NavPage>('dashboard');
  const [scopeFilter, setScopeFilter] = useState<ScopeFilter>('active_semester');
  const [selectedDrawerDate, setSelectedDrawerDate] = useState<string | null>(
    null,
  );
  const [toasts, setToasts] = useState<UndoToastItem[]>([]);
  const toastTimersRef = useRef<Map<string, number>>(new Map());
  const stateRef = useRef<AttendanceAppState>(state);
  stateRef.current = state;

  useEffect(() => {
    saveStateToStorage(state);
  }, [state]);

  useEffect(() => {
    const root = document.documentElement;
    if (state.settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state.settings.theme]);

  useEffect(() => {
    const timersMap = toastTimersRef.current;
    return () => {
      for (const timerId of timersMap.values()) {
        window.clearTimeout(timerId);
      }
      timersMap.clear();
    };
  }, []);

  const activeSemester = useMemo(() => {
    return (
      state.semesters.find((s) => s.id === state.settings.activeSemesterId) ??
      state.semesters[0]
    );
  }, [state.semesters, state.settings.activeSemesterId]);

  const dismissToast = useCallback((id: string) => {
    const timer = toastTimersRef.current.get(id);
    if (timer !== undefined) {
      window.clearTimeout(timer);
      toastTimersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushUndoToast = useCallback(
    (date: string, message: string, previousRecord: DayRecord | undefined) => {
      const id = generateId('toast');
      const item: UndoToastItem = {
        id,
        date,
        message,
        previousRecord: cloneDayRecord(previousRecord),
      };
      setToasts((prev) => [...prev.slice(-2), item]);
      const timerId = window.setTimeout(() => {
        toastTimersRef.current.delete(id);
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 6500);
      toastTimersRef.current.set(id, timerId);
    },
    [],
  );

  const undoToast = useCallback(
    (id: string) => {
      const found = toasts.find((t) => t.id === id);
      if (!found) {
        return;
      }
      setState((prev) => {
        const nextRecords = { ...prev.dayRecords };
        if (found.previousRecord) {
          nextRecords[found.date] = found.previousRecord;
        } else {
          delete nextRecords[found.date];
        }
        return { ...prev, dayRecords: nextRecords };
      });
      dismissToast(id);
    },
    [dismissToast, toasts],
  );

  const openDayDrawer = useCallback((date: string) => {
    setSelectedDrawerDate(date);
  }, []);

  const closeDayDrawer = useCallback(() => {
    setSelectedDrawerDate(null);
  }, []);

  const setBlockStatus = useCallback(
    (
      date: string,
      periods: PeriodNumber[],
      status: AttendanceStatus,
      snapshot: SlotSnapshot,
    ) => {
      setState((prev) => {
        const existing = prev.dayRecords[date] ?? { date, periods: {} };
        const nextPeriods: Partial<Record<PeriodNumber, SlotMark>> = {
          ...existing.periods,
        };
        for (const p of periods) {
          if (status === 'unmarked') {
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
        const nextRecord: DayRecord = {
          ...existing,
          periods: nextPeriods,
        };
        return {
          ...prev,
          dayRecords: {
            ...prev.dayRecords,
            [date]: nextRecord,
          },
        };
      });
    },
    [],
  );

  const markAllDay = useCallback(
    (date: string, status: 'present' | 'absent') => {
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

      setState((prev) => {
        const existing = prev.dayRecords[date] ?? { date, periods: {} };
        const nextPeriods: Partial<Record<PeriodNumber, SlotMark>> = {
          ...existing.periods,
        };

        for (const block of resolved.blocks) {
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
          ...prev,
          dayRecords: {
            ...prev.dayRecords,
            [date]: {
              ...existing,
              periods: nextPeriods,
              extraClasses:
                nextExtra.length > 0 ? nextExtra : existing.extraClasses,
            },
          },
        };
      });

      const label = status === 'present' ? 'Present' : 'Absent';
      pushUndoToast(
        date,
        `Marked all (${totalChanged}) ${label} for ${formatDisplayDate(date)}`,
        snapshotPrev,
      );
    },
    [pushUndoToast],
  );

  const toggleDayHoliday = useCallback(
    (date: string, isHoliday: boolean, reason?: string) => {
      const snapshotPrev = cloneDayRecord(stateRef.current.dayRecords[date]);
      setState((prev) => {
        const existing = prev.dayRecords[date] ?? { date, periods: {} };
        return {
          ...prev,
          dayRecords: {
            ...prev.dayRecords,
            [date]: {
              ...existing,
              dayHoliday: {
                isHoliday,
                reason: reason?.trim() || (isHoliday ? 'Holiday' : undefined),
              },
            },
          },
        };
      });
      pushUndoToast(
        date,
        isHoliday
          ? `Marked ${formatDisplayDate(date)} as Holiday`
          : `Restored classes on ${formatDisplayDate(date)}`,
        snapshotPrev,
      );
    },
    [pushUndoToast],
  );

  const clearDayAttendance = useCallback(
    (date: string) => {
      const snapshotPrev = cloneDayRecord(stateRef.current.dayRecords[date]);
      setState((prev) => {
        const nextRecords = { ...prev.dayRecords };
        delete nextRecords[date];
        return {
          ...prev,
          dayRecords: nextRecords,
        };
      });
      pushUndoToast(
        date,
        `Cleared day records for ${formatDisplayDate(date)}`,
        snapshotPrev,
      );
    },
    [pushUndoToast],
  );

  const setDayNote = useCallback((date: string, note: string) => {
    setState((prev) => {
      const existing = prev.dayRecords[date] ?? { date, periods: {} };
      return {
        ...prev,
        dayRecords: {
          ...prev.dayRecords,
          [date]: {
            ...existing,
            note,
          },
        },
      };
    });
  }, []);

  const setPeriodOverride = useCallback(
    (date: string, period: PeriodNumber, override: PeriodOverride | null) => {
      setState((prev) => {
        const existing = prev.dayRecords[date] ?? { date, periods: {} };
        const nextOverrides = { ...(existing.overrides ?? {}) };
        if (override === null) {
          delete nextOverrides[period];
        } else {
          nextOverrides[period] = override;
        }
        return {
          ...prev,
          dayRecords: {
            ...prev.dayRecords,
            [date]: {
              ...existing,
              overrides:
                Object.keys(nextOverrides).length > 0 ? nextOverrides : undefined,
            },
          },
        };
      });
    },
    [],
  );

  const addExtraClass = useCallback(
    (date: string, item: Omit<ExtraClassItem, 'id'>) => {
      setState((prev) => {
        const existing = prev.dayRecords[date] ?? { date, periods: {} };
        const extra: ExtraClassItem = { ...item, id: generateId('extra') };
        return {
          ...prev,
          dayRecords: {
            ...prev.dayRecords,
            [date]: {
              ...existing,
              extraClasses: [...(existing.extraClasses ?? []), extra],
            },
          },
        };
      });
    },
    [],
  );

  const updateExtraClassStatus = useCallback(
    (date: string, extraId: string, status: AttendanceStatus) => {
      setState((prev) => {
        const existing = prev.dayRecords[date];
        if (!existing?.extraClasses) {
          return prev;
        }
        return {
          ...prev,
          dayRecords: {
            ...prev.dayRecords,
            [date]: {
              ...existing,
              extraClasses: existing.extraClasses.map((ex) =>
                ex.id === extraId ? { ...ex, status } : ex,
              ),
            },
          },
        };
      });
    },
    [],
  );

  const removeExtraClass = useCallback((date: string, extraId: string) => {
    setState((prev) => {
      const existing = prev.dayRecords[date];
      if (!existing?.extraClasses) {
        return prev;
      }
      return {
        ...prev,
        dayRecords: {
          ...prev.dayRecords,
          [date]: {
            ...existing,
            extraClasses: existing.extraClasses.filter((ex) => ex.id !== extraId),
          },
        },
      };
    });
  }, []);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        ...patch,
      },
    }));
  }, []);

  const updatePeriodTimings = useCallback((timings: PeriodTiming[]) => {
    setState((prev) => ({
      ...prev,
      periodTimings: timings,
    }));
  }, []);

  const resetPeriodTimingsToDefault = useCallback(() => {
    setState((prev) => ({
      ...prev,
      periodTimings: DEFAULT_PERIOD_TIMINGS.map((p) => ({ ...p })),
    }));
  }, []);

  const setSemesterBatch = useCallback((semesterId: string, batch: BatchId) => {
    setState((prev) => ({
      ...prev,
      semesters: prev.semesters.map((sem) =>
        sem.id === semesterId ? { ...sem, activeBatch: batch } : sem,
      ),
    }));
  }, []);

  const addSemester = useCallback((sem: Omit<Semester, 'id'>): string => {
    const newId = generateId('sem');
    setState((prev) => ({
      ...prev,
      semesters: [...prev.semesters, { ...sem, id: newId }],
    }));
    return newId;
  }, []);

  const updateSemester = useCallback(
    (semesterId: string, patch: Partial<Omit<Semester, 'id'>>) => {
      setState((prev) => ({
        ...prev,
        semesters: prev.semesters.map((sem) =>
          sem.id === semesterId ? { ...sem, ...patch } : sem,
        ),
      }));
    },
    [],
  );

  const duplicateSemester = useCallback(
    (sourceSemesterId: string): string | null => {
      const source = state.semesters.find((s) => s.id === sourceSemesterId);
      if (!source) {
        return null;
      }
      const newId = generateId('sem');
      const subjectIdMap = new Map<string, string>();
      const clonedSubjects: Subject[] = source.subjects.map((sub) => {
        const clonedSubId = generateId('sub');
        subjectIdMap.set(sub.id, clonedSubId);
        return { ...sub, id: clonedSubId };
      });
      const clonedSchedule: TimetableEntry[] = source.weeklySchedule.map(
        (entry) => ({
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
        }),
      );
      const created: Semester = {
        ...source,
        id: newId,
        name: `${source.name} (Copy)`,
        subjects: clonedSubjects,
        weeklySchedule: clonedSchedule,
      };
      setState((prev) => ({
        ...prev,
        semesters: [...prev.semesters, created],
      }));
      return newId;
    },
    [state.semesters],
  );

  const cloneStructureIntoSemester = useCallback(
    (
      sourceSemesterId: string,
      targetSemesterId: string,
      mode: 'subjects_only' | 'subjects_and_timetable',
    ) => {
      setState((prev) => {
        const source = prev.semesters.find((s) => s.id === sourceSemesterId);
        const target = prev.semesters.find((s) => s.id === targetSemesterId);
        if (!source || !target) {
          return prev;
        }
        const subjectIdMap = new Map<string, string>();
        const clonedSubjects: Subject[] = source.subjects.map((sub) => {
          const newSubId = generateId('sub');
          subjectIdMap.set(sub.id, newSubId);
          return { ...sub, id: newSubId };
        });

        const clonedSchedule: TimetableEntry[] =
          mode === 'subjects_and_timetable'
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
            : target.weeklySchedule;

        return {
          ...prev,
          semesters: prev.semesters.map((sem) =>
            sem.id === targetSemesterId
              ? {
                  ...sem,
                  subjects: clonedSubjects,
                  weeklySchedule: clonedSchedule,
                }
              : sem,
          ),
        };
      });
    },
    [],
  );

  const deleteSemester = useCallback((semesterId: string) => {
    setState((prev) => {
      if (prev.semesters.length <= 1) {
        return prev;
      }
      const nextSemesters = prev.semesters.filter((s) => s.id !== semesterId);
      const nextActiveId =
        prev.settings.activeSemesterId === semesterId
          ? nextSemesters[0].id
          : prev.settings.activeSemesterId;
      return {
        ...prev,
        semesters: nextSemesters,
        settings: {
          ...prev.settings,
          activeSemesterId: nextActiveId,
        },
      };
    });
  }, []);

  const upsertSubject = useCallback((semesterId: string, subject: Subject) => {
    setState((prev) => ({
      ...prev,
      semesters: prev.semesters.map((sem) => {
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
    }));
  }, []);

  const deleteSubject = useCallback((semesterId: string, subjectId: string) => {
    setState((prev) => ({
      ...prev,
      semesters: prev.semesters.map((sem) => {
        if (sem.id !== semesterId) {
          return sem;
        }
        return {
          ...sem,
          subjects: sem.subjects.filter((s) => s.id !== subjectId),
          // Remove schedule references to the deleted subject while preserving historical dayRecords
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
    }));
  }, []);

  const upsertTimetableEntry = useCallback(
    (semesterId: string, entry: TimetableEntry) => {
      setState((prev) => ({
        ...prev,
        semesters: prev.semesters.map((sem) => {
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
      }));
    },
    [],
  );

  const deleteTimetableEntry = useCallback(
    (semesterId: string, entryId: string) => {
      setState((prev) => ({
        ...prev,
        semesters: prev.semesters.map((sem) =>
          sem.id === semesterId
            ? {
                ...sem,
                weeklySchedule: sem.weeklySchedule.filter(
                  (e) => e.id !== entryId,
                ),
              }
            : sem,
        ),
      }));
    },
    [],
  );

  const swapAllBatchSplits = useCallback((semesterId: string) => {
    setState((prev) => ({
      ...prev,
      semesters: prev.semesters.map((sem) => {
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
                ? {
                    B1: entry.batchRooms.B2,
                    B2: entry.batchRooms.B1,
                  }
                : undefined,
            };
          }
          if (entry.batchScope === 'B1') {
            return { ...entry, batchScope: 'B2' as const };
          }
          if (entry.batchScope === 'B2') {
            return { ...entry, batchScope: 'B1' as const };
          }
          return entry;
        });
        return {
          ...sem,
          weeklySchedule: swappedSchedule,
        };
      }),
    }));
  }, []);

  const swapSlotBatchSplit = useCallback(
    (
      semesterId: string,
      dayOfWeek: DayOfWeek,
      startPeriod: PeriodNumber,
      endPeriod: PeriodNumber,
    ) => {
      setState((prev) => ({
        ...prev,
        semesters: prev.semesters.map((sem) => {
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
                  ? {
                      B1: entry.batchRooms.B2,
                      B2: entry.batchRooms.B1,
                    }
                  : undefined,
              };
            }
            if (entry.batchScope === 'B1') {
              return { ...entry, batchScope: 'B2' as const };
            }
            if (entry.batchScope === 'B2') {
              return { ...entry, batchScope: 'B1' as const };
            }
            return entry;
          });
          return {
            ...sem,
            weeklySchedule: swappedSchedule,
          };
        }),
      }));
    },
    [],
  );

  const addHoliday = useCallback((holiday: Omit<HolidayEvent, 'id'>) => {
    setState((prev) => ({
      ...prev,
      holidays: [...prev.holidays, { ...holiday, id: generateId('hol') }],
    }));
  }, []);

  const updateHoliday = useCallback(
    (id: string, patch: Partial<Omit<HolidayEvent, 'id'>>) => {
      setState((prev) => ({
        ...prev,
        holidays: prev.holidays.map((h) =>
          h.id === id ? { ...h, ...patch } : h,
        ),
      }));
    },
    [],
  );

  const deleteHoliday = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      holidays: prev.holidays.filter((h) => h.id !== id),
    }));
  }, []);

  const addHolidayPresets = useCallback(
    (presets: Omit<HolidayEvent, 'id'>[]): number => {
      const current = stateRef.current;
      const existingKeys = new Set(
        current.holidays.map((h) => `${h.startDate}::${h.endDate}::${h.name}`),
      );
      const toAdd: HolidayEvent[] = [];
      for (const p of presets) {
        const key = `${p.startDate}::${p.endDate}::${p.name}`;
        if (!existingKeys.has(key)) {
          toAdd.push({ ...p, id: generateId('hol') });
        }
      }
      if (toAdd.length === 0) {
        return 0;
      }
      setState((prev) => ({
        ...prev,
        holidays: [...prev.holidays, ...toAdd],
      }));
      return toAdd.length;
    },
    [],
  );

  const importState = useCallback((nextState: AttendanceAppState) => {
    setState(nextState);
  }, []);

  const loadDemoData = useCallback(() => {
    setState((prev) => ({
      ...prev,
      dayRecords: buildDemoDayRecords(prev),
    }));
  }, []);

  const resetAllData = useCallback(() => {
    setState(createInitialState());
  }, []);

  const value = useMemo<AttendanceStoreContextValue>(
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
    <AttendanceStoreContext.Provider value={value}>
      {children}
    </AttendanceStoreContext.Provider>
  );
}

export function useAttendanceStore(): AttendanceStoreContextValue {
  const ctx = useContext(AttendanceStoreContext);
  if (!ctx) {
    throw new Error(
      'useAttendanceStore must be used inside AttendanceStoreProvider',
    );
  }
  return ctx;
}
