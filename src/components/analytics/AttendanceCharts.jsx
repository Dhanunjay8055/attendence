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
import { ATTENDANCE_ZONE } from '../../constants/attendance';

function getZoneBarColor(zone) {
  if (zone === ATTENDANCE_ZONE.SAFE) return '#10b981';
  if (zone === ATTENDANCE_ZONE.WARNING) return '#f59e0b';
  if (zone === ATTENDANCE_ZONE.DANGER) return '#f43f5e';
  return '#94a3b8';
}

export function AttendanceCharts({
  barData,
  trendData,
  targetPercentage,
  condonationPercentage,
}) {
  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      {/* Subject Comparison Bar Chart */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-5">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
          Subject Attendance % Comparison
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Dashed green line marks your {targetPercentage}% target threshold.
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
                  <Cell key={entry.code} fill={getZoneBarColor(entry.zone)} />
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
  );
}
