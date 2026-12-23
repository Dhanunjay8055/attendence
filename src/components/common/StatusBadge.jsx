import {
  AlertCircle,
  Ban,
  Briefcase,
  Check,
  Circle,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import { ATTENDANCE_STATUS, ATTENDANCE_ZONE } from '../../constants/attendance';
import { cn } from '../../utils/cn';

export function StatusBadge({ status, compact = false }) {
  if (status === ATTENDANCE_STATUS.PRESENT) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700 dark:border-emerald-800/70 dark:bg-emerald-950/60 dark:text-emerald-300">
        <Check className="h-3 w-3" />
        <span>{compact ? 'P' : 'Present (P)'}</span>
      </span>
    );
  }
  if (status === ATTENDANCE_STATUS.ABSENT) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 text-xs font-semibold text-rose-700 dark:border-rose-800/70 dark:bg-rose-950/60 dark:text-rose-300">
        <X className="h-3 w-3" />
        <span>{compact ? 'A' : 'Absent (A)'}</span>
      </span>
    );
  }
  if (status === ATTENDANCE_STATUS.OD) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 text-xs font-semibold text-blue-700 dark:border-blue-800/70 dark:bg-blue-950/60 dark:text-blue-300">
        <Briefcase className="h-3 w-3" />
        <span>OD</span>
      </span>
    );
  }
  if (status === ATTENDANCE_STATUS.CANCELLED) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
        <Ban className="h-3 w-3" />
        <span>{compact ? 'C' : 'Cancelled (C)'}</span>
      </span>
    );
  }
  if (status === ATTENDANCE_STATUS.MIXED) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-700 dark:border-amber-800/70 dark:bg-amber-950/60 dark:text-amber-300">
        <AlertCircle className="h-3 w-3" />
        <span>Mixed</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2 py-0.5 text-xs font-medium text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">
      <Circle className="h-3 w-3" />
      <span>{compact ? '—' : 'Unmarked'}</span>
    </span>
  );
}

export function ZoneBadge({ zone, targetPct, condonationPct, className }) {
  if (zone === ATTENDANCE_ZONE.SAFE) {
    return (
      <span
        className={cn(
          'inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/50 dark:text-emerald-300',
          className,
        )}
      >
        <ShieldCheck className="h-3.5 w-3.5" />
        Safe (&ge; {targetPct}%)
      </span>
    );
  }
  if (zone === ATTENDANCE_ZONE.WARNING) {
    return (
      <span
        className={cn(
          'inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700 dark:border-amber-800/60 dark:bg-amber-950/50 dark:text-amber-300',
          className,
        )}
      >
        <AlertCircle className="h-3.5 w-3.5" />
        Condonation ({condonationPct}%&ndash;{(targetPct - 0.01).toFixed(2)}%)
      </span>
    );
  }
  if (zone === ATTENDANCE_ZONE.DANGER) {
    return (
      <span
        className={cn(
          'inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 dark:border-rose-800/60 dark:bg-rose-950/50 dark:text-rose-300',
          className,
        )}
      >
        <ShieldAlert className="h-3.5 w-3.5" />
        Shortage (&lt; {condonationPct}%)
      </span>
    );
  }
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300',
        className,
      )}
    >
      <Circle className="h-3.5 w-3.5" />
      No Classes Marked
    </span>
  );
}
