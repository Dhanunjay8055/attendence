import { Info } from 'lucide-react';
import { useState } from 'react';
import { useAttendanceStore } from '../../hooks/useAttendanceStore';

export function ScopeSelector() {
  const { state, scopeFilter, setScopeFilter, activeSemester } =
    useAttendanceStore();
  const [showFormula, setShowFormula] = useState(false);

  return (
    <div className="flex flex-wrap items-center gap-2">
      <label className="flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-400">
        <span>Scope:</span>
        <select
          value={scopeFilter}
          onChange={(e) => setScopeFilter(e.target.value)}
          className="max-w-[230px] rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 shadow-sm focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 sm:max-w-none"
        >
          <option value="active_semester">
            Active Semester ({activeSemester?.name ?? 'Default'})
          </option>
          {state.semesters.map((sem) => (
            <option key={sem.id} value={sem.id}>
              {sem.name} ({sem.startDate} to {sem.endDate})
            </option>
          ))}
          <option value="full_year">
            Full 365-Day Year (Dec 2026 &ndash; Nov 2027)
          </option>
        </select>
      </label>

      <div className="relative">
        <button
          type="button"
          onClick={() => setShowFormula((v) => !v)}
          aria-expanded={showFormula}
          className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
        >
          <Info className="h-3.5 w-3.5 text-indigo-500" />
          <span>Formula</span>
        </button>

        {showFormula && (
          <div className="absolute right-0 top-full z-30 mt-2 w-72 rounded-xl border border-slate-200 bg-white p-3.5 text-xs shadow-xl dark:border-slate-700 dark:bg-slate-900 sm:w-80">
            <p className="font-semibold text-slate-900 dark:text-slate-100">
              Attendance % Formula
            </p>
            <p className="mt-1.5 rounded-lg bg-slate-100 px-2.5 py-2 font-mono text-[11px] text-slate-800 dark:bg-slate-800 dark:text-slate-200">
              (Present{state.settings.odRule === 'present' ? ' + OD' : ''}) /
              (Present + Absent
              {state.settings.odRule === 'present' ? ' + OD' : ''}) &times; 100
            </p>
            <ul className="mt-2 space-y-1 text-slate-600 dark:text-slate-400">
              <li>
                &bull; Counting Mode:{' '}
                <strong className="text-slate-800 dark:text-slate-200">
                  {state.settings.countingMode === 'period'
                    ? 'Period-based (1 per period)'
                    : 'Session-based (1 per merged block)'}
                </strong>
              </li>
              <li>
                &bull; OD Rule:{' '}
                <strong className="text-slate-800 dark:text-slate-200">
                  {state.settings.odRule === 'present'
                    ? 'Counted as Present'
                    : 'Excluded from Total'}
                </strong>
              </li>
              <li>&bull; Cancelled, Holiday, and Unmarked slots are excluded.</li>
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
