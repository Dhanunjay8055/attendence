import { useState } from 'react';
import { PeriodTimingsEditor } from '../components/timetable/PeriodTimingsEditor';
import { SemesterManager } from '../components/timetable/SemesterManager';
import { SubjectManager } from '../components/timetable/SubjectManager';
import { TimetableGridEditor } from '../components/timetable/TimetableGridEditor';
import { useAttendanceStore } from '../hooks/useAttendanceStore';
import { cn } from '../utils/cn';

export function TimetablePage() {
  const { state, activeSemester } = useAttendanceStore();
  const [selectedSemId, setSelectedSemId] = useState(
    () => activeSemester?.id ?? state.semesters[0].id,
  );

  const editingSemester =
    state.semesters.find((s) => s.id === selectedSemId) ?? state.semesters[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white sm:text-xl">
            Semesters, Subjects &amp; Weekly Timetable
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            All semesters share the same 8 daily period timings while keeping
            independent subjects and schedules.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {state.semesters.map((sem) => (
            <button
              key={sem.id}
              type="button"
              onClick={() => setSelectedSemId(sem.id)}
              className={cn(
                'rounded-xl border px-3 py-1.5 text-xs font-semibold transition',
                editingSemester.id === sem.id
                  ? 'border-indigo-600 bg-indigo-600 text-white'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200',
              )}
            >
              {sem.name}
            </button>
          ))}
        </div>
      </div>

      <SemesterManager
        selectedSemesterId={editingSemester.id}
        onSelectSemester={setSelectedSemId}
      />

      <SubjectManager semester={editingSemester} />

      <TimetableGridEditor semester={editingSemester} />

      <PeriodTimingsEditor />
    </div>
  );
}
