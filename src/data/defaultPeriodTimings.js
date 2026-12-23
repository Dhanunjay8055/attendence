/**
 * Global shared daily period timings (shared across all semesters).
 * Editable in Semesters & Timetable -> Global Shared Daily Period Timings.
 */
export const DEFAULT_PERIOD_TIMINGS = [
  {
    id: 'P1',
    kind: 'period',
    periodNumber: 1,
    label: 'P1',
    startTime: '09:00 AM',
    endTime: '10:00 AM',
  },
  {
    id: 'P2',
    kind: 'period',
    periodNumber: 2,
    label: 'P2',
    startTime: '10:00 AM',
    endTime: '10:55 AM',
  },
  {
    id: 'P3',
    kind: 'period',
    periodNumber: 3,
    label: 'P3',
    startTime: '10:55 AM',
    endTime: '11:50 AM',
  },
  {
    id: 'LUNCH',
    kind: 'break',
    label: 'LUNCH',
    startTime: '11:50 AM',
    endTime: '12:45 PM',
  },
  {
    id: 'P4',
    kind: 'period',
    periodNumber: 4,
    label: 'P4',
    startTime: '12:45 PM',
    endTime: '01:40 PM',
  },
  {
    id: 'P5',
    kind: 'period',
    periodNumber: 5,
    label: 'P5',
    startTime: '01:40 PM',
    endTime: '02:30 PM',
  },
  {
    id: 'P6',
    kind: 'period',
    periodNumber: 6,
    label: 'P6',
    startTime: '02:30 PM',
    endTime: '03:20 PM',
  },
  {
    id: 'P7',
    kind: 'period',
    periodNumber: 7,
    label: 'P7',
    startTime: '03:20 PM',
    endTime: '04:10 PM',
  },
  {
    id: 'P8',
    kind: 'period',
    periodNumber: 8,
    label: 'P8',
    startTime: '04:10 PM',
    endTime: '05:00 PM',
  },
];
