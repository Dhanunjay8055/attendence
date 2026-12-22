import { Clock, RotateCcw } from 'lucide-react';
import { useAttendanceStore } from '../../hooks/useAttendanceStore';
import { cn } from '../../utils/cn';

export function PeriodTimingsEditor() {
  const { state, updatePeriodTimings, resetPeriodTimingsToDefault } =
    useAttendanceStore();

  const handleSlotChange = (
    id: string,
    field: 'label' | 'startTime' | 'endTime',
    value: string,
  ) => {
    const next = state.periodTimings.map((slot) =>
      slot.id === id ? { ...slot, [field]: value } : slot,
    );
    updatePeriodTimings(next);
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/70 dark:text-indigo-400">
            <Clock className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Global Shared Daily Period Timings
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Shared automatically across every semester (8 periods + Lunch
              Break).
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={resetPeriodTimingsToDefault}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset Default Timings
        </button>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
        {state.periodTimings.map((slot) => {
          const isBreak = slot.kind === 'break';
          return (
            <div
              key={slot.id}
              className={cn(
                'rounded-xl border p-3',
                isBreak
                  ? 'border-amber-200 bg-amber-50/60 dark:border-amber-900/50 dark:bg-amber-950/20'
                  : 'border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-950/50',
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <input
                  type="text"
                  aria-label={`Label for ${slot.id}`}
                  value={slot.label}
                  onChange={(e) =>
                    handleSlotChange(slot.id, 'label', e.target.value)
                  }
                  className="w-24 rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-bold text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {isBreak ? 'Break' : `Period ${slot.periodNumber}`}
                </span>
              </div>

              <div className="mt-2 grid grid-cols-2 gap-2">
                <label className="block text-[11px] text-slate-500 dark:text-slate-400">
                  <span className="mb-0.5 block">Start</span>
                  <input
                    type="text"
                    value={slot.startTime}
                    onChange={(e) =>
                      handleSlotChange(slot.id, 'startTime', e.target.value)
                    }
                    className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                </label>
                <label className="block text-[11px] text-slate-500 dark:text-slate-400">
                  <span className="mb-0.5 block">End</span>
                  <input
                    type="text"
                    value={slot.endTime}
                    onChange={(e) =>
                      handleSlotChange(slot.id, 'endTime', e.target.value)
                    }
                    className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                </label>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
