import { useMemo } from 'react';
import { useAttendanceStore } from '../../hooks/useAttendanceStore';
import { computeAnalytics } from '../../utils/attendanceEngine';
import { formatDisplayDate, getTodayLocalDateStr } from '../../utils/dateUtils';

export function PrintReportView() {
  const { state, scopeFilter, activeSemester } = useAttendanceStore();
  const analytics = useMemo(
    () => computeAnalytics(state, scopeFilter),
    [state, scopeFilter],
  );
  const today = getTodayLocalDateStr();

  return (
    <div className="print-only hidden bg-white p-6 text-slate-900">
      <div className="border-b-2 border-slate-900 pb-4">
        <h1 className="text-2xl font-bold">
          365-Day Academic Attendance Report (Dec 2026 &ndash; Nov 2027)
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Generated on {formatDisplayDate(today)} &middot; Active Semester:{' '}
          {activeSemester?.name} (Batch {activeSemester?.activeBatch}) &middot;
          Counting Mode: {state.settings.countingMode} &middot; Target:{' '}
          {state.settings.targetPercentage}%
        </p>
      </div>

      <div className="mt-5 grid grid-cols-4 gap-4 rounded-xl border border-slate-300 p-4 text-center">
        <div>
          <p className="text-xs uppercase text-slate-500">Overall %</p>
          <p className="text-2xl font-bold">
            {analytics.overall.percentage === null
              ? '—'
              : `${analytics.overall.percentage.toFixed(2)}%`}
          </p>
        </div>
        <div>
          <p className="text-xs uppercase text-slate-500">Attended</p>
          <p className="text-2xl font-bold">{analytics.overall.attended}</p>
        </div>
        <div>
          <p className="text-xs uppercase text-slate-500">Conducted</p>
          <p className="text-2xl font-bold">{analytics.overall.conducted}</p>
        </div>
        <div>
          <p className="text-xs uppercase text-slate-500">Absent</p>
          <p className="text-2xl font-bold">{analytics.overall.absent}</p>
        </div>
      </div>

      <h2 className="mt-6 text-lg font-bold">Subject-Wise Breakdown</h2>
      <table className="mt-2 w-full border-collapse border border-slate-300 text-left text-xs">
        <thead>
          <tr className="bg-slate-100">
            <th className="border border-slate-300 px-3 py-2">Code</th>
            <th className="border border-slate-300 px-3 py-2">Subject Name</th>
            <th className="border border-slate-300 px-3 py-2">Category</th>
            <th className="border border-slate-300 px-3 py-2 text-right">
              Present
            </th>
            <th className="border border-slate-300 px-3 py-2 text-right">
              Absent
            </th>
            <th className="border border-slate-300 px-3 py-2 text-right">
              OD
            </th>
            <th className="border border-slate-300 px-3 py-2 text-right">
              Conducted
            </th>
            <th className="border border-slate-300 px-3 py-2 text-right">%</th>
          </tr>
        </thead>
        <tbody>
          {analytics.subjects.map((sub) => (
            <tr key={`${sub.semesterId}-${sub.subjectId}`}>
              <td className="border border-slate-300 px-3 py-1.5 font-bold">
                {sub.code}
              </td>
              <td className="border border-slate-300 px-3 py-1.5">{sub.name}</td>
              <td className="border border-slate-300 px-3 py-1.5">
                {sub.category}
              </td>
              <td className="border border-slate-300 px-3 py-1.5 text-right">
                {sub.present}
              </td>
              <td className="border border-slate-300 px-3 py-1.5 text-right">
                {sub.absent}
              </td>
              <td className="border border-slate-300 px-3 py-1.5 text-right">
                {sub.od}
              </td>
              <td className="border border-slate-300 px-3 py-1.5 text-right">
                {sub.conducted}
              </td>
              <td className="border border-slate-300 px-3 py-1.5 text-right font-bold">
                {sub.percentage === null ? '—' : `${sub.percentage.toFixed(1)}%`}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
