import type { AttendanceZone } from '../../types/attendance';

interface AttendanceRingProps {
  percentage: number | null;
  zone: AttendanceZone;
  size?: number;
  strokeWidth?: number;
  subtitle?: string;
}

export function AttendanceRing({
  percentage,
  zone,
  size = 152,
  strokeWidth = 12,
  subtitle = 'Overall',
}: AttendanceRingProps) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = percentage === null ? 0 : Math.min(100, Math.max(0, percentage));
  const strokeDashoffset = circumference - (clamped / 100) * circumference;

  const strokeColor =
    zone === 'safe'
      ? '#10b981'
      : zone === 'warning'
        ? '#f59e0b'
        : zone === 'danger'
          ? '#f43f5e'
          : '#94a3b8';

  return (
    <div
      className="relative inline-flex shrink-0 items-center justify-center"
      style={{ width: size, height: size }}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90 transform"
        aria-hidden="true"
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          className="text-slate-200 dark:text-slate-800"
        />
        {percentage !== null && (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            className="transition-all duration-500 ease-out"
          />
        )}
      </svg>

      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
          {percentage === null ? '—' : `${percentage.toFixed(1)}%`}
        </span>
        <span className="mt-0.5 text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
          {subtitle}
        </span>
      </div>
    </div>
  );
}
