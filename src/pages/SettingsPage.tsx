import {
  CalendarPlus,
  Database,
  Download,
  FileSpreadsheet,
  Plus,
  Printer,
  RotateCcw,
  Sliders,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { useRef, useState } from 'react';
import { ConfirmModal } from '../components/common/ConfirmModal';
import { OPTIONAL_AP_HOLIDAY_PRESETS } from '../data/defaultHolidays';
import { useAttendanceStore } from '../hooks/useAttendanceStore';
import type {
  AttendanceAppState,
  BatchId,
  CountingMode,
  HolidayEventType,
  OdRule,
} from '../types/attendance';
import { ACADEMIC_END_DATE, ACADEMIC_START_DATE } from '../utils/dateUtils';
import {
  exportAttendanceAsCsv,
  exportStateAsJson,
} from '../utils/exportUtils';
import { validateAttendanceState } from '../utils/storage';

export function SettingsPage() {
  const {
    state,
    activeSemester,
    updateSettings,
    setSemesterBatch,
    addHoliday,
    updateHoliday,
    deleteHoliday,
    addHolidayPresets,
    importState,
    loadDemoData,
    resetAllData,
  } = useAttendanceStore();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [holName, setHolName] = useState('');
  const [holStart, setHolStart] = useState('2027-01-20');
  const [holEnd, setHolEnd] = useState('2027-01-20');
  const [holType, setHolType] = useState<HolidayEventType>('holiday');
  const [holCountsAsOff, setHolCountsAsOff] = useState(true);

  const [statusMessage, setStatusMessage] = useState<{
    tone: 'ok' | 'error';
    text: string;
  } | null>(null);

  const [pendingImportState, setPendingImportState] =
    useState<AttendanceAppState | null>(null);
  const [confirmLoadDemo, setConfirmLoadDemo] = useState(false);
  const [confirmResetAll, setConfirmResetAll] = useState(false);

  const handleAddHoliday = (e: React.FormEvent) => {
    e.preventDefault();
    if (!holName.trim() || !holStart || !holEnd) {
      return;
    }
    const start = holStart <= holEnd ? holStart : holEnd;
    const end = holEnd >= holStart ? holEnd : holStart;
    addHoliday({
      name: holName.trim(),
      startDate: start,
      endDate: end,
      type: holType,
      countsAsHoliday: holCountsAsOff,
    });
    setHolName('');
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) {
      return;
    }
    try {
      const text = await file.text();
      const parsed: unknown = JSON.parse(text);
      const check = validateAttendanceState(parsed);
      if (!check.valid) {
        setStatusMessage({ tone: 'error', text: check.error });
        return;
      }
      setPendingImportState(check.state);
      setStatusMessage(null);
    } catch {
      setStatusMessage({
        tone: 'error',
        text: 'Could not parse JSON backup file. Please verify the file is valid JSON.',
      });
    }
  };

  const sortedHolidays = [...state.holidays].sort((a, b) =>
    a.startDate.localeCompare(b.startDate),
  );

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-bold text-slate-900 dark:text-white sm:text-xl">
          Settings, Holidays &amp; Data Management
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Configure attendance thresholds, counting rules, academic holidays,
          and backups.
        </p>
      </div>

      {statusMessage && (
        <div
          className={
            statusMessage.tone === 'ok'
              ? 'rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200'
              : 'rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-800 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-200'
          }
        >
          {statusMessage.text}
        </div>
      )}

      {/* Attendance Rules */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/70 dark:text-indigo-400">
            <Sliders className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Attendance Rules &amp; Preferences
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Defaults are tuned for JNTUK B.Tech CSE norms (75% target, 65%
              condonation).
            </p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {activeSemester && (
            <label className="block text-xs">
              <span className="mb-1 block font-semibold text-slate-700 dark:text-slate-300">
                Active Batch ({activeSemester.name})
              </span>
              <select
                value={activeSemester.activeBatch}
                onChange={(e) =>
                  setSemesterBatch(
                    activeSemester.id,
                    e.target.value as BatchId,
                  )
                }
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-950"
              >
                <option value="B1">Batch B1</option>
                <option value="B2">Batch B2</option>
              </select>
            </label>
          )}

          <label className="block text-xs">
            <span className="mb-1 block font-semibold text-slate-700 dark:text-slate-300">
              Safe Target % (Green Zone)
            </span>
            <input
              type="number"
              min={1}
              max={100}
              value={state.settings.targetPercentage}
              onChange={(e) =>
                updateSettings({
                  targetPercentage: Math.max(
                    1,
                    Math.min(100, Number(e.target.value) || 75),
                  ),
                })
              }
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-950"
            />
          </label>

          <label className="block text-xs">
            <span className="mb-1 block font-semibold text-slate-700 dark:text-slate-300">
              Condonation / Warning % (Amber Floor)
            </span>
            <input
              type="number"
              min={0}
              max={99}
              value={state.settings.condonationPercentage}
              onChange={(e) =>
                updateSettings({
                  condonationPercentage: Math.max(
                    0,
                    Math.min(99, Number(e.target.value) || 65),
                  ),
                })
              }
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-950"
            />
          </label>

          <label className="block text-xs">
            <span className="mb-1 block font-semibold text-slate-700 dark:text-slate-300">
              Lab / Block Counting Mode
            </span>
            <select
              value={state.settings.countingMode}
              onChange={(e) =>
                updateSettings({
                  countingMode: e.target.value as CountingMode,
                })
              }
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-950"
            >
              <option value="period">
                Period-based (3-period lab = 3 units)
              </option>
              <option value="session">
                Session-based (1 merged block = 1 unit)
              </option>
            </select>
          </label>

          <label className="block text-xs">
            <span className="mb-1 block font-semibold text-slate-700 dark:text-slate-300">
              OD / Duty Leave Rule
            </span>
            <select
              value={state.settings.odRule}
              onChange={(e) =>
                updateSettings({ odRule: e.target.value as OdRule })
              }
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-950"
            >
              <option value="present">Count OD as Present (attended &amp; conducted)</option>
              <option value="excluded">Exclude OD from Total</option>
            </select>
          </label>

          <label className="block text-xs">
            <span className="mb-1 block font-semibold text-slate-700 dark:text-slate-300">
              Appearance Theme
            </span>
            <select
              value={state.settings.theme}
              onChange={(e) =>
                updateSettings({
                  theme: e.target.value === 'dark' ? 'dark' : 'light',
                })
              }
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-950"
            >
              <option value="light">Light Mode</option>
              <option value="dark">Dark Mode</option>
            </select>
          </label>
        </div>
      </section>

      {/* Holiday & Academic Event Manager */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/70 dark:text-indigo-400">
              <CalendarPlus className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Holidays &amp; Academic Events ({sortedHolidays.length})
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Add single dates or ranges (Exam Weeks, Semester Breaks,
                Festivals).
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              const added = addHolidayPresets(OPTIONAL_AP_HOLIDAY_PRESETS);
              setStatusMessage({
                tone: 'ok',
                text:
                  added > 0
                    ? `Added ${added} editable AP/India festival placeholder(s).`
                    : 'All suggested AP/India holiday placeholders are already added.',
              });
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <Sparkles className="h-3.5 w-3.5 text-indigo-500" />
            Add AP/India Holiday Placeholders
          </button>
        </div>

        <form
          onSubmit={handleAddHoliday}
          className="mt-4 grid grid-cols-1 gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs dark:border-slate-800 dark:bg-slate-950/50 sm:grid-cols-2 lg:grid-cols-6"
        >
          <input
            type="text"
            required
            placeholder="Event / Holiday Name"
            value={holName}
            onChange={(e) => setHolName(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 dark:border-slate-700 dark:bg-slate-900 lg:col-span-2"
          />
          <input
            type="date"
            required
            min={ACADEMIC_START_DATE}
            max={ACADEMIC_END_DATE}
            value={holStart}
            onChange={(e) => setHolStart(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 dark:border-slate-700 dark:bg-slate-900"
          />
          <input
            type="date"
            required
            min={ACADEMIC_START_DATE}
            max={ACADEMIC_END_DATE}
            value={holEnd}
            onChange={(e) => setHolEnd(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 dark:border-slate-700 dark:bg-slate-900"
          />
          <select
            value={holType}
            onChange={(e) => setHolType(e.target.value as HolidayEventType)}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 dark:border-slate-700 dark:bg-slate-900"
          >
            <option value="holiday">Holiday</option>
            <option value="exam">Exam Week</option>
            <option value="break">Semester Break</option>
            <option value="event">College Event</option>
          </select>
          <div className="flex items-center justify-between gap-2">
            <label className="flex items-center gap-1.5 text-[11px] font-medium text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={holCountsAsOff}
                onChange={(e) => setHolCountsAsOff(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-indigo-600"
              />
              <span>No classes</span>
            </label>
            <button
              type="submit"
              className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-2 font-semibold text-white hover:bg-indigo-700"
            >
              <Plus className="h-3.5 w-3.5" />
              Add
            </button>
          </div>
        </form>

        <div className="mt-3 max-h-72 space-y-2 overflow-y-auto pr-1">
          {sortedHolidays.map((hol) => (
            <div
              key={hol.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-800"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-slate-900 dark:text-white">
                    {hol.name}
                  </span>
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    {hol.type}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {hol.startDate === hol.endDate
                    ? hol.startDate
                    : `${hol.startDate} → ${hol.endDate}`}
                </p>
              </div>

              <div className="flex items-center gap-3">
                <label className="flex items-center gap-1.5 text-[11px] font-medium text-slate-600 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={hol.countsAsHoliday}
                    onChange={(e) =>
                      updateHoliday(hol.id, {
                        countsAsHoliday: e.target.checked,
                      })
                    }
                    className="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600"
                  />
                  <span>Holiday / Off</span>
                </label>

                <button
                  type="button"
                  onClick={() => deleteHoliday(hol.id)}
                  aria-label={`Delete holiday ${hol.name}`}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Backup, Export, Print & Demo Controls */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/70 dark:text-indigo-400">
            <Database className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Backup, Export, Print &amp; Demo Data
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              All data is stored locally in your browser under key{' '}
              <code className="rounded bg-slate-100 px-1 py-0.5 dark:bg-slate-800">
                attendance_tracker_v1
              </code>
              .
            </p>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => exportStateAsJson(state)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            <Download className="h-4 w-4" />
            Export JSON Backup
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <Upload className="h-4 w-4" />
            Import JSON Backup
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleFileChange}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => exportAttendanceAsCsv(state)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
            Export CSV Report
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <Printer className="h-4 w-4 text-slate-500" />
            Print / Save PDF Report
          </button>
        </div>

        <div className="mt-5 flex flex-wrap gap-2.5 border-t border-slate-200 pt-4 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setConfirmLoadDemo(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-900 dark:bg-indigo-950/60 dark:text-indigo-300"
          >
            <Sparkles className="h-4 w-4" />
            Load Demo Data
          </button>

          <button
            type="button"
            onClick={() => setConfirmResetAll(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-300"
          >
            <RotateCcw className="h-4 w-4" />
            Reset All Data
          </button>
        </div>
      </section>

      <ConfirmModal
        open={pendingImportState !== null}
        tone="primary"
        title="Restore JSON Backup?"
        description="This backup passed schema validation. Restoring will replace your current semesters, period timings, holidays, and attendance records."
        confirmLabel="Restore Backup"
        onConfirm={() => {
          if (pendingImportState) {
            importState(pendingImportState);
            setStatusMessage({
              tone: 'ok',
              text: 'Backup restored successfully.',
            });
          }
          setPendingImportState(null);
        }}
        onCancel={() => setPendingImportState(null)}
      />

      <ConfirmModal
        open={confirmLoadDemo}
        tone="primary"
        title="Load Demo Attendance Data?"
        description="This fills sample attendance from Dec 1, 2026 to Feb 20, 2027 so you can preview analytics, charts, and alerts. Existing daily marks will be replaced."
        confirmLabel="Load Demo Data"
        onConfirm={() => {
          loadDemoData();
          setConfirmLoadDemo(false);
          setStatusMessage({
            tone: 'ok',
            text: 'Demo attendance records loaded for Dec 2026 – Feb 2027.',
          });
        }}
        onCancel={() => setConfirmLoadDemo(false)}
      />

      <ConfirmModal
        open={confirmResetAll}
        tone="danger"
        title="Reset All Attendance Data?"
        description="This erases all marked attendance, notes, extra classes, and custom timetable edits, restoring the clean initial state (all days Unmarked)."
        confirmLabel="Reset Everything"
        onConfirm={() => {
          resetAllData();
          setConfirmResetAll(false);
          setStatusMessage({
            tone: 'ok',
            text: 'All data reset to clean initial defaults.',
          });
        }}
        onCancel={() => setConfirmResetAll(false)}
      />
    </div>
  );
}
