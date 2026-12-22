export type PeriodNumber = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

export type DayOfWeek = 1 | 2 | 3 | 4 | 5 | 6; // Mon = 1 ... Sat = 6

export type WeekdayIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6; // Sun = 0 ... Sat = 6

export type BatchId = 'B1' | 'B2';

export type SubjectCategory =
  | 'Theory'
  | 'Lab'
  | 'Training'
  | 'Project/Activity'
  | 'MOOC';

export type AttendanceStatus =
  | 'present'
  | 'absent'
  | 'cancelled'
  | 'od'
  | 'unmarked';

export type CountingMode = 'period' | 'session';

export type OdRule = 'present' | 'excluded';

export type ThemeMode = 'light' | 'dark';

export type NavPage =
  | 'dashboard'
  | 'calendar'
  | 'analytics'
  | 'timetable'
  | 'settings';

export type ScopeFilter = 'active_semester' | 'full_year' | string;

export interface PeriodTiming {
  id: string;
  kind: 'period' | 'break';
  periodNumber?: PeriodNumber;
  label: string;
  startTime: string;
  endTime: string;
}

export interface Subject {
  id: string;
  code: string;
  name: string;
  category: SubjectCategory;
  room?: string;
  color: string;
  trackInStats: boolean;
}

export interface TimetableEntry {
  id: string;
  dayOfWeek: DayOfWeek;
  startPeriod: PeriodNumber;
  periodSpan: number;
  batchScope?: 'ALL' | BatchId;
  subjectId?: string;
  batchSplit?: {
    B1: string;
    B2: string;
  };
  room?: string;
  batchRooms?: {
    B1?: string;
    B2?: string;
  };
}

export interface Semester {
  id: string;
  name: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  activeBatch: BatchId;
  subjects: Subject[];
  weeklySchedule: TimetableEntry[];
}

export interface SlotMark {
  status: AttendanceStatus;
  subjectId?: string;
  subjectCode?: string;
  subjectName?: string;
  category?: SubjectCategory;
  color?: string;
}

export interface PeriodOverride {
  subjectId?: string;
  customCode?: string;
  customName?: string;
  category?: SubjectCategory;
  room?: string;
}

export interface ExtraClassItem {
  id: string;
  label: string;
  timeRange: string;
  subjectId?: string;
  subjectCode: string;
  subjectName: string;
  category: SubjectCategory;
  color: string;
  span: number;
  status: AttendanceStatus;
  room?: string;
  trackInStats: boolean;
}

export interface DayRecord {
  date: string;
  periods: Partial<Record<PeriodNumber, SlotMark>>;
  overrides?: Partial<Record<PeriodNumber, PeriodOverride>>;
  extraClasses?: ExtraClassItem[];
  dayHoliday?: {
    isHoliday: boolean;
    reason?: string;
  };
  note?: string;
}

export type HolidayEventType = 'holiday' | 'exam' | 'break' | 'event';

export interface HolidayEvent {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  type: HolidayEventType;
  countsAsHoliday: boolean;
}

export interface AppSettings {
  targetPercentage: number;
  condonationPercentage: number;
  countingMode: CountingMode;
  odRule: OdRule;
  theme: ThemeMode;
  activeSemesterId: string;
}

export interface AttendanceAppState {
  schemaVersion: 1;
  periodTimings: PeriodTiming[];
  semesters: Semester[];
  dayRecords: Record<string, DayRecord>;
  holidays: HolidayEvent[];
  settings: AppSettings;
}

export interface ResolvedBlock {
  blockKey: string;
  startPeriod: PeriodNumber;
  endPeriod: PeriodNumber;
  span: number;
  periodNumbers: PeriodNumber[];
  timeRange: string;
  periodLabel: string;
  subjectId?: string;
  subjectCode: string;
  subjectName: string;
  category: SubjectCategory;
  color: string;
  room?: string;
  trackInStats: boolean;
  isOverridden: boolean;
  batchTag?: BatchId;
  periodStatuses: Partial<Record<PeriodNumber, AttendanceStatus>>;
  effectiveStatus: AttendanceStatus | 'mixed';
}

export type DayVisualStatus =
  | 'present'
  | 'mixed'
  | 'absent'
  | 'holiday'
  | 'unmarked';

export interface DayVisualSummary {
  visualStatus: DayVisualStatus;
  attendedUnits: number;
  conductedUnits: number;
  cancelledUnits: number;
  odUnits: number;
  unmarkedUnits: number;
  totalScheduledUnits: number;
  percentage: number | null;
}

export interface ResolvedDay {
  date: string;
  weekday: WeekdayIndex;
  isSunday: boolean;
  semester: Semester | null;
  isHoliday: boolean;
  holidayReason: string | null;
  holidayEvent: HolidayEvent | null;
  blocks: ResolvedBlock[];
  extraClasses: ExtraClassItem[];
  note: string;
  summary: DayVisualSummary;
}

export type AttendanceZone = 'safe' | 'warning' | 'danger' | 'none';

export interface AttendanceCounts {
  present: number;
  absent: number;
  od: number;
  cancelled: number;
  unmarked: number;
  attended: number;
  conducted: number;
  percentage: number | null;
  zone: AttendanceZone;
  safeToSkip: number | null;
  mustAttend: number | null;
  cannotRecover100: boolean;
}

export interface SubjectStats extends AttendanceCounts {
  subjectId: string;
  code: string;
  name: string;
  category: SubjectCategory;
  color: string;
  room?: string;
  trackInStats: boolean;
  semesterId: string;
  semesterName: string;
}

export interface MonthlyTrendPoint {
  monthKey: string;
  label: string;
  shortLabel: string;
  attended: number;
  conducted: number;
  percentage: number | null;
}

export interface UndoToastItem {
  id: string;
  message: string;
  date: string;
  previousRecord: DayRecord | undefined;
}
