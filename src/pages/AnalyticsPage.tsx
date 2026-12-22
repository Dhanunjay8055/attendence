import { BarChart3 } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { LeaveSimulator } from '../components/analytics/LeaveSimulator';
import { EmptyState } from '../components/common/EmptyState';
import { ScopeSelector } from '../components/common/ScopeSelector';
import { useAttendanceStore } from '../hooks/useAttendanceStore';
import type { SubjectCategory, SubjectStats } from '../types/attendance';
import { computeAnalytics } from '../utils/attendanceEngine';
import { cn } from '../utils/cn';

type CategoryFilter = 'ALL' | SubjectCategory;
type SortKey = 'lowest' | 'highest' | 'code' | 'conducted';

const CATEGORY_OPTIONS: CategoryFilter[] = [
  'ALL',
  'Theory',
  'Lab',
  'Training',
  'Project/Activity',
  'MOOC',
];

function getZoneBarColor(zone: SubjectStats['zone']): string {
  if (zone === 'safe') return '#10b981';
  if (zone === 'warning') return '#f59e0b';
  if (zone === 'danger') return '#f43f5e';
  return '#94a3b8';
}

export function AnalyticsPage() {
  const { state, scopeFilter, setActiveNav } = useAttendanceStore();
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('ALL');
  const [sortBy, setSortBy] = useState<SortKey>('lowest');

  const analytics = useMemo(
    () => computeAnalytics(state, scopeFilter),
    [state, scopeFilter],
  );

  const filteredSubjects = useMemo(() => {
    const base =
      categoryFilter === 'ALL'
        ? analytics.subjects
        : analytics.subjects.filter((s) => s.category === categoryFilter);

    const copy = [...base];
    copy.sort((a, b) => {
      if (sortBy === 'code') {
        return a.code.localeCompare(b.code);
      }
      if (sortBy === 'conducted') {
        return b.conducted - a.conducted;
      }
      const aPct = a.percentage ?? (sortBy === 'lowest' ? 999 : -1);
      const bPct = b.percentage ?? (sortBy === 'lowest' ? 999 : -1);
      return sortBy === 'lowest' ? aPct - bPct : bPct - aPct;
    });
    return copy;
  }, [analytics.subjects, categoryFilter, sortBy]);

  const barData = useMemo(
    () =>
      filteredSubjects
        .filter((s) => s.conducted > 0)
        .map((s) => ({
          code: s.code,
          name: s.name,
          percentage: Number((s.percentage ?? 0).toFixed(2)),
          attended: s.attended,
          conducted: s.conducted,
          zone: s.zone,
        })),
    [filteredSubjects],
  );

  const trendData = useMemo(
    () =>
      analytics.monthlyTrend.map((m) => ({
        shortLabel: m.shortLabel,
        label: m.label,
        percentage:
          m.percentage === null ? null : Number(m.percentage.toFixed(2)),
        attended: m.attended,
        conducted: m.conducted,
      })),
    [analytics.monthlyTrend],
  );

  const hasAnyTrendData = trendData.some((t) => t.percentage !== null);
  const { targetPercentage, condonationPercentage } = state.settings;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white sm:text-xl">
            Subjects &amp; Analytics
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Subject-wise breakdown, skip/recovery projections, and monthly
            trends.
          </p>
        </div>
        <ScopeSelector />
      </div>

      {/* Filters & Sort */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap gap-1.5">
          {CATEGORY_OPTIONS.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={cn(
                'rounded-lg px-2.5 py-1.5 text-xs font-semibold transition',
                categoryFilter === cat
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700',
              )}
            >
              {cat === 'ALL' ? 'All Categories' : cat}
            </button>
          ))}
        </div>

        <label className="flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-400">
          <span>Sort:</span>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortKey)}
            className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            <option value="lowest">Lowest % First</option>
            <option value="highest">Highest % First</option>
            <option value="conducted">Most Conducted</option>
            <option value="code">Subject Code (A–Z)</option>
          </select>
        </label>
      </div>

      {/* Charts Section */}
      {barData.length === 0 && !hasAnyTrendData ? (
        <EmptyState
          icon={<BarChart3 className="h-6 w-6" />}
          title="Charts will appear once classes are marked"
          description="Mark attendance in the 365-Day Calendar (or preview with Load Demo Data in Settings) to visualize subject comparisons and monthly trends."
          action={
            <button
              type="button"
              onClick={() => setActiveNav('calendar')}
              className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              Go to Calendar
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {/* Subject Comparison Bar Chart */}
          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-5">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Subject Attendance % Comparison
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Dashed line marks your {targetPercentage}% target threshold.
            </p>
            <div className="mt-4 h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={barData}
                  margin={{ top: 10, right: 12, left: -16, bottom: 24 }}
                >
                  <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                  <XAxis
                    dataKey="code"
                    tick={{ fontSize: 11 }}
                    interval={0}
                    angle={-25}
                    textAnchor="end"
                    height={52}
                  />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                  <Tooltip
                    formatter={(value) => [`${String(value ?? 0)}%`, 'Attendance']}
                    contentStyle={{
                      backgroundColor: '#ffffff',
                      color: '#0f172a',
                      borderRadius: '12px',
                      border: '1px solid #e2e8f0',
                      fontSize: '12px',
                    }}
                  />
                  <ReferenceLine
                    y={targetPercentage}
                    stroke="#10b981"
                    strokeDasharray="4 4"
                  />
                  <ReferenceLine
                    y={condonationPercentage}
                    stroke="#f59e0b"
                    strokeDasharray="3 3"
                  />
                  <Bar dataKey="percentage" radius={[6, 6, 0, 0]}>
                    {barData.map((entry) => (
                      <Cell
                        key={entry.code}
                        fill={getZoneBarColor(entry.zone)}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* Monthly Trend Line Chart */}
          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-5">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Monthly Attendance Trend
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Month-by-month percentage across Dec 2026 &ndash; Nov 2027.
            </p>
            <div className="mt-4 h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={trendData}
                  margin={{ top: 10, right: 16, left: -16, bottom: 8 }}
                >
                  <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                  <XAxis dataKey="shortLabel" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                  <Tooltip
                    formatter={(value) => [
                      value === null || value === undefined
                        ? '—'
                        : `${String(value)}%`,
                      'Monthly %',
                    ]}
                    contentStyle={{
                      backgroundColor: '#ffffff',
                      color: '#0f172a',
                      borderRadius: '12px',
                      border: '1px solid #e2e8f0',
                      fontSize: '12px',
                    }}
                  />
                  <ReferenceLine
                    y={targetPercentage}
                    stroke="#10b981"
                    strokeDasharray="4 4"
                  />
                  <Line
                    type="monotone"
                    dataKey="percentage"
                    stroke="#6366f1"
                    strokeWidth={3}
                    dot={{ r: 4, fill: '#6366f1' }}
                    connectNulls={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </section>
        </div>
      )}

      {/* Subject Breakdown: Mobile Cards + Desktop Table */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-5">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            Subject Breakdown ({filteredSubjects.length})
          </h3>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Target &ge; {targetPercentage}% &middot; Condonation &ge;{' '}
            {condonationPercentage}%
          </span>
        </div>

        {/* Mobile Cards (< md) */}
        <div className="space-y-3 md:hidden">
          {filteredSubjects.map((sub) => (
            <div
              key={`mob-${sub.semesterId}-${sub.subjectId}`}
              className="rounded-xl border border-slate-200 p-3.5 dark:border-slate-800"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className="h-3 w-3 shrink-0 rounded-full"
                      style={{ backgroundColor: sub.color }}
                    />
                    <span className="font-bold text-slate-900 dark:text-white">
                      {sub.code}
                    </span>
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      {sub.category}
                    </span>
                  </div>
                  <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                    {sub.name}
                  </p>
                </div>

                <span
                  className={cn(
                    'text-sm font-bold',
                    sub.zone === 'safe'
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : sub.zone === 'warning'
                        ? 'text-amber-600 dark:text-amber-400'
                        : sub.zone === 'danger'
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-slate-400',
                  )}
                >
                  {sub.percentage === null
                    ? '—'
                    : `${sub.percentage.toFixed(1)}%`}
                </span>
              </div>

              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div
                  className="h-full rounded-full transition-all"
                  style={{
                    width: `${sub.percentage ?? 0}%`,
                    backgroundColor: getZoneBarColor(sub.zone),
                  }}
                />
              </div>

              <div className="mt-2.5 flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
                <span>
                  {sub.attended}/{sub.conducted} attended (A: {sub.absent}, OD:{' '}
                  {sub.od})
                </span>
                {sub.cannotRecover100 ? (
                  <span className="font-semibold text-rose-600">
                    100% locked
                  </span>
                ) : sub.mustAttend !== null ? (
                  <span className="rounded bg-rose-100 px-2 py-0.5 font-semibold text-rose-700 dark:bg-rose-950 dark:text-rose-300">
                    Attend {sub.mustAttend}
                  </span>
                ) : sub.safeToSkip !== null ? (
                  <span className="rounded bg-emerald-100 px-2 py-0.5 font-semibold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                    Skip {sub.safeToSkip}
                  </span>
                ) : (
                  <span>—</span>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Desktop Table (md+) */}
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <th className="py-2.5 pr-3">Subject</th>
                <th className="px-3 py-2.5">Category</th>
                <th className="px-3 py-2.5 text-right">P / A / OD</th>
                <th className="px-3 py-2.5 text-right">Conducted</th>
                <th className="w-44 px-3 py-2.5">Progress</th>
                <th className="px-3 py-2.5 text-right">%</th>
                <th className="py-2.5 pl-3 text-right">Skip / Recover</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredSubjects.map((sub) => (
                <tr
                  key={`${sub.semesterId}-${sub.subjectId}`}
                  className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                >
                  <td className="py-3 pr-3">
                    <div className="flex items-center gap-2">
                      <span
                        className="h-3 w-3 shrink-0 rounded-full"
                        style={{ backgroundColor: sub.color }}
                      />
                      <div>
                        <span className="font-bold text-slate-900 dark:text-white">
                          {sub.code}
                        </span>
                        {!sub.trackInStats && (
                          <span className="ml-1.5 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500 dark:bg-slate-800">
                            Excluded from %
                          </span>
                        )}
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {sub.name}
                          {scopeFilter === 'full_year'
                            ? ` · ${sub.semesterName}`
                            : ''}
                        </p>
                      </div>
                    </div>
                  </td>

                  <td className="px-3 py-3 text-slate-600 dark:text-slate-300">
                    {sub.category}
                  </td>

                  <td className="px-3 py-3 text-right font-mono text-slate-700 dark:text-slate-300">
                    {sub.present} / {sub.absent} / {sub.od}
                  </td>

                  <td className="px-3 py-3 text-right font-semibold text-slate-900 dark:text-white">
                    {sub.conducted}
                  </td>

                  <td className="px-3 py-3">
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${sub.percentage ?? 0}%`,
                          backgroundColor: getZoneBarColor(sub.zone),
                        }}
                      />
                    </div>
                  </td>

                  <td
                    className={cn(
                      'px-3 py-3 text-right font-bold',
                      sub.zone === 'safe'
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : sub.zone === 'warning'
                          ? 'text-amber-600 dark:text-amber-400'
                          : sub.zone === 'danger'
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-slate-400',
                    )}
                  >
                    {sub.percentage === null
                      ? '—'
                      : `${sub.percentage.toFixed(1)}%`}
                  </td>

                  <td className="py-3 pl-3 text-right">
                    {sub.cannotRecover100 ? (
                      <span className="rounded-lg bg-rose-100 px-2 py-1 text-[11px] font-semibold text-rose-700 dark:bg-rose-950 dark:text-rose-300">
                        100% unreachable
                      </span>
                    ) : sub.mustAttend !== null ? (
                      <span className="rounded-lg bg-rose-100 px-2 py-1 text-[11px] font-semibold text-rose-700 dark:bg-rose-950 dark:text-rose-300">
                        Must attend {sub.mustAttend}
                      </span>
                    ) : sub.safeToSkip !== null ? (
                      <span className="rounded-lg bg-emerald-100 px-2 py-1 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                        Safe to skip {sub.safeToSkip}
                      </span>
                    ) : (
                      <span className="text-slate-400">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* What-If Leave Simulator */}
      <LeaveSimulator />
    </div>
  );
}
