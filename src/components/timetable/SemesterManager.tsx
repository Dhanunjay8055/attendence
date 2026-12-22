import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  Layers,
  Plus,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { useAttendanceStore } from '../../hooks/useAttendanceStore';
import type { BatchId } from '../../types/attendance';
import { cn } from '../../utils/cn';
import { ACADEMIC_END_DATE, ACADEMIC_START_DATE } from '../../utils/dateUtils';
import { findSemesterOverlaps } from '../../utils/scheduleResolver';
import { ConfirmModal } from '../common/ConfirmModal';

interface SemesterManagerProps {
  selectedSemesterId: string;
  onSelectSemester: (semesterId: string) => void;
}

export function SemesterManager({
  selectedSemesterId,
  onSelectSemester,
}: SemesterManagerProps) {
  const {
    state,
    updateSettings,
    addSemester,
    updateSemester,
    duplicateSemester,
    cloneStructureIntoSemester,
    deleteSemester,
  } = useAttendanceStore();

  const [showNewForm, setShowNewForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newStart, setNewStart] = useState('2027-07-01');
  const [newEnd, setNewEnd] = useState('2027-11-30');
  const [newBatch, setNewBatch] = useState<BatchId>('B1');
  const [cloneSourceId, setCloneSourceId] = useState('');
  const [deletingSemId, setDeletingSemId] = useState<string | null>(null);

  const overlaps = findSemesterOverlaps(state.semesters);

  const handleCreateSemester = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newStart || !newEnd || newStart > newEnd) {
      return;
    }
    const createdId = addSemester({
      name: newName.trim(),
      startDate: newStart,
      endDate: newEnd,
      activeBatch: newBatch,
      subjects: [],
      weeklySchedule: [],
    });
    if (cloneSourceId) {
      cloneStructureIntoSemester(
        cloneSourceId,
        createdId,
        'subjects_and_timetable',
      );
    }
    onSelectSemester(createdId);
    setNewName('');
    setShowNewForm(false);
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/70 dark:text-indigo-400">
            <Layers className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Semesters (Shared Bell Schedule)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Each semester has its own date range, subjects, batch, and Mon–Sat
              timetable.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowNewForm((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          Add Semester
        </button>
      </div>

      {/* Overlap Warnings */}
      {overlaps.length > 0 && (
        <div className="mt-3 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-200">
          <div className="flex items-center gap-2 font-bold">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
            <span>Semester Date Overlap Detected</span>
          </div>
          <ul className="mt-1 space-y-0.5 pl-6">
            {overlaps.map((ov) => (
              <li key={`${ov.semesterA.id}-${ov.semesterB.id}`}>
                <strong>{ov.semesterA.name}</strong> and{' '}
                <strong>{ov.semesterB.name}</strong> overlap from{' '}
                <span className="font-mono">{ov.overlapStart}</span> to{' '}
                <span className="font-mono">{ov.overlapEnd}</span>.
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* New Semester Form */}
      {showNewForm && (
        <form
          onSubmit={handleCreateSemester}
          className="mt-4 space-y-3 rounded-xl border border-indigo-200 bg-indigo-50/50 p-3.5 text-xs dark:border-indigo-800/60 dark:bg-indigo-950/20"
        >
          <p className="font-bold text-indigo-950 dark:text-indigo-200">
            Create New Semester
          </p>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            <input
              type="text"
              required
              placeholder="Semester Name (e.g. IV CSE SEM-1)"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs dark:border-slate-700 dark:bg-slate-900 sm:col-span-2"
            />
            <input
              type="date"
              required
              min={ACADEMIC_START_DATE}
              max={ACADEMIC_END_DATE}
              value={newStart}
              onChange={(e) => setNewStart(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
            />
            <input
              type="date"
              required
              min={ACADEMIC_START_DATE}
              max={ACADEMIC_END_DATE}
              value={newEnd}
              onChange={(e) => setNewEnd(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={newBatch}
                onChange={(e) => setNewBatch(e.target.value as BatchId)}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
              >
                <option value="B1">Batch B1</option>
                <option value="B2">Batch B2</option>
              </select>

              <select
                value={cloneSourceId}
                onChange={(e) => setCloneSourceId(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
              >
                <option value="">Start with blank timetable</option>
                {state.semesters.map((s) => (
                  <option key={s.id} value={s.id}>
                    Clone subjects &amp; timetable from {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowNewForm(false)}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                Create Semester
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Semester Cards */}
      <div className="mt-4 grid grid-cols-1 gap-3 lg:grid-cols-2">
        {state.semesters.map((sem) => {
          const isEditingSelected = sem.id === selectedSemesterId;
          const isActiveDefault = sem.id === state.settings.activeSemesterId;
          const isBlank =
            sem.subjects.length === 0 && sem.weeklySchedule.length === 0;
          const otherSemesters = state.semesters.filter((s) => s.id !== sem.id);

          return (
            <div
              key={sem.id}
              className={cn(
                'rounded-2xl border p-4 transition',
                isEditingSelected
                  ? 'border-indigo-500 bg-indigo-50/30 ring-1 ring-indigo-500/30 dark:border-indigo-500 dark:bg-indigo-950/20'
                  : 'border-slate-200 bg-slate-50/50 dark:border-slate-800 dark:bg-slate-950/40',
              )}
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <input
                  type="text"
                  aria-label={`Semester name for ${sem.name}`}
                  value={sem.name}
                  onChange={(e) =>
                    updateSemester(sem.id, { name: e.target.value })
                  }
                  className="min-w-0 flex-1 rounded-lg border border-transparent bg-transparent px-1.5 py-0.5 text-sm font-bold text-slate-900 hover:border-slate-200 focus:border-indigo-500 focus:bg-white focus:outline-none dark:text-white dark:hover:border-slate-700 dark:focus:bg-slate-900"
                />

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onSelectSemester(sem.id)}
                    className={cn(
                      'rounded-lg px-2.5 py-1 text-[11px] font-semibold transition',
                      isEditingSelected
                        ? 'bg-indigo-600 text-white'
                        : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200',
                    )}
                  >
                    {isEditingSelected ? 'Editing' : 'Edit Timetable'}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      const dupId = duplicateSemester(sem.id);
                      if (dupId) {
                        onSelectSemester(dupId);
                      }
                    }}
                    title="Duplicate semester"
                    aria-label={`Duplicate ${sem.name}`}
                    className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>

                  {state.semesters.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setDeletingSemId(sem.id)}
                      title="Delete semester"
                      aria-label={`Delete ${sem.name}`}
                      className="rounded-lg border border-slate-200 bg-white p-1.5 text-rose-500 hover:bg-rose-50 dark:border-slate-700 dark:bg-slate-800 dark:hover:bg-rose-950/50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>

              <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
                <label className="text-[11px] text-slate-500 dark:text-slate-400">
                  <span className="mb-0.5 block">Start Date</span>
                  <input
                    type="date"
                    min={ACADEMIC_START_DATE}
                    max={ACADEMIC_END_DATE}
                    value={sem.startDate}
                    onChange={(e) =>
                      updateSemester(sem.id, { startDate: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                </label>

                <label className="text-[11px] text-slate-500 dark:text-slate-400">
                  <span className="mb-0.5 block">End Date</span>
                  <input
                    type="date"
                    min={ACADEMIC_START_DATE}
                    max={ACADEMIC_END_DATE}
                    value={sem.endDate}
                    onChange={(e) =>
                      updateSemester(sem.id, { endDate: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                </label>

                <label className="text-[11px] text-slate-500 dark:text-slate-400">
                  <span className="mb-0.5 block">Active Batch</span>
                  <select
                    value={sem.activeBatch}
                    onChange={(e) =>
                      updateSemester(sem.id, {
                        activeBatch: e.target.value as BatchId,
                      })
                    }
                    className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  >
                    <option value="B1">Batch B1</option>
                    <option value="B2">Batch B2</option>
                  </select>
                </label>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-slate-500 dark:text-slate-400">
                  {sem.subjects.length} subjects &middot;{' '}
                  {sem.weeklySchedule.length} scheduled slots
                </span>

                <button
                  type="button"
                  onClick={() => updateSettings({ activeSemesterId: sem.id })}
                  className={cn(
                    'inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold',
                    isActiveDefault
                      ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                      : 'text-slate-600 hover:bg-slate-200/70 dark:text-slate-300 dark:hover:bg-slate-800',
                  )}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {isActiveDefault ? 'Active Semester' : 'Set as Active'}
                </button>
              </div>

              {/* Quick-start clone flow for blank Semester 2 */}
              {isBlank && otherSemesters.length > 0 && (
                <div className="mt-3 rounded-xl border border-dashed border-indigo-300 bg-white p-3 text-xs dark:border-indigo-800 dark:bg-slate-900">
                  <p className="font-semibold text-slate-800 dark:text-slate-200">
                    Quick-Start: Blank Semester Ready to Customize
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                    Clone subjects or the full weekly structure from another
                    semester, or add new subjects below.
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        cloneStructureIntoSemester(
                          otherSemesters[0].id,
                          sem.id,
                          'subjects_only',
                        );
                        onSelectSemester(sem.id);
                      }}
                      className="rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-800 dark:bg-indigo-950/70 dark:text-indigo-300"
                    >
                      Clone Subjects Only
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        cloneStructureIntoSemester(
                          otherSemesters[0].id,
                          sem.id,
                          'subjects_and_timetable',
                        );
                        onSelectSemester(sem.id);
                      }}
                      className="rounded-lg bg-indigo-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-indigo-700"
                    >
                      Clone Full Structure from {otherSemesters[0].name}
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <ConfirmModal
        open={deletingSemId !== null}
        title="Delete Semester?"
        description="This removes the semester configuration and its timetable. Existing marked daily attendance records will stay preserved in storage."
        confirmLabel="Delete Semester"
        onConfirm={() => {
          if (deletingSemId) {
            deleteSemester(deletingSemId);
          }
          setDeletingSemId(null);
        }}
        onCancel={() => setDeletingSemId(null)}
      />
    </section>
  );
}
