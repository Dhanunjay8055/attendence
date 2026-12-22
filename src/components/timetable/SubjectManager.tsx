import { BookOpen, Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useAttendanceStore } from '../../hooks/useAttendanceStore';
import type { Semester, Subject, SubjectCategory } from '../../types/attendance';

const CATEGORIES: SubjectCategory[] = [
  'Theory',
  'Lab',
  'Training',
  'Project/Activity',
  'MOOC',
];

const PALETTE = [
  '#2563eb',
  '#7c3aed',
  '#0891b2',
  '#059669',
  '#d97706',
  '#db2777',
  '#ea580c',
  '#4f46e5',
  '#0d9488',
  '#16a34a',
  '#e11d48',
  '#64748b',
];

interface SubjectManagerProps {
  semester: Semester;
}

export function SubjectManager({ semester }: SubjectManagerProps) {
  const { upsertSubject, deleteSubject } = useAttendanceStore();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState<SubjectCategory>('Theory');
  const [room, setRoom] = useState('');
  const [color, setColor] = useState(PALETTE[0]);
  const [trackInStats, setTrackInStats] = useState(true);

  const resetForm = () => {
    setEditingId(null);
    setCode('');
    setName('');
    setCategory('Theory');
    setRoom('');
    setColor(PALETTE[semester.subjects.length % PALETTE.length]);
    setTrackInStats(true);
    setShowForm(false);
  };

  const openEdit = (sub: Subject) => {
    setEditingId(sub.id);
    setCode(sub.code);
    setName(sub.name);
    setCategory(sub.category);
    setRoom(sub.room ?? '');
    setColor(sub.color);
    setTrackInStats(sub.trackInStats);
    setShowForm(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) {
      return;
    }
    const id =
      editingId ??
      `sub-${code
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString(36)}`;

    upsertSubject(semester.id, {
      id,
      code: code.trim(),
      name: name.trim() || code.trim(),
      category,
      room: room.trim() || undefined,
      color,
      trackInStats,
    });
    resetForm();
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/70 dark:text-indigo-400">
            <BookOpen className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Subjects ({semester.subjects.length}) &mdash; {semester.name}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Printed codes appear as primary badges; edit names, rooms,
              colors, or stats tracking anytime.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            if (showForm) {
              resetForm();
            } else {
              setEditingId(null);
              setColor(PALETTE[semester.subjects.length % PALETTE.length]);
              setShowForm(true);
            }
          }}
          className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          Add Subject
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="mt-4 space-y-3 rounded-xl border border-indigo-200 bg-indigo-50/50 p-3.5 text-xs dark:border-indigo-800/60 dark:bg-indigo-950/20"
        >
          <p className="font-bold text-indigo-950 dark:text-indigo-200">
            {editingId ? 'Edit Subject' : 'Add New Subject'}
          </p>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            <input
              type="text"
              required
              placeholder="Code (e.g. CD, CC LAB 1)"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-900"
            />
            <input
              type="text"
              placeholder="Full Name (e.g. Compiler Design)"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as SubjectCategory)}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <input
              type="text"
              placeholder="Default Room (optional)"
              value={room}
              onChange={(e) => setRoom(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-slate-600 dark:text-slate-300">Color:</span>
              {PALETTE.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  aria-label={`Select color ${c}`}
                  className="h-5 w-5 rounded-full border-2 transition"
                  style={{
                    backgroundColor: c,
                    borderColor: color === c ? '#0f172a' : 'transparent',
                  }}
                />
              ))}
            </div>

            <label className="flex items-center gap-2 font-medium text-slate-700 dark:text-slate-200">
              <input
                type="checkbox"
                checked={trackInStats}
                onChange={(e) => setTrackInStats(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-indigo-600"
              />
              <span>Track in Attendance %</span>
            </label>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={resetForm}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              {editingId ? 'Save Subject' : 'Add Subject'}
            </button>
          </div>
        </form>
      )}

      {semester.subjects.length === 0 ? (
        <div className="mt-4 rounded-xl border border-dashed border-slate-300 p-6 text-center text-xs text-slate-500 dark:border-slate-700 dark:text-slate-400">
          No subjects in this semester yet. Click &ldquo;Add Subject&rdquo; or
          clone subjects from an existing semester above.
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {semester.subjects.map((sub) => (
            <div
              key={sub.id}
              className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2.5 dark:border-slate-800 dark:bg-slate-950/50"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span
                    className="h-3 w-3 shrink-0 rounded-full"
                    style={{ backgroundColor: sub.color }}
                  />
                  <span className="truncate text-xs font-bold text-slate-900 dark:text-white">
                    {sub.code}
                  </span>
                  <span className="rounded bg-slate-200/80 px-1.5 py-0.5 text-[10px] font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                    {sub.category}
                  </span>
                </div>
                <p className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-slate-400">
                  {sub.name}
                  {sub.room ? ` · ${sub.room}` : ''}
                  {!sub.trackInStats ? ' · Excluded from %' : ''}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => openEdit(sub)}
                  aria-label={`Edit ${sub.code}`}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-white hover:text-indigo-600 dark:hover:bg-slate-800"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => deleteSubject(semester.id, sub.id)}
                  aria-label={`Delete ${sub.code}`}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/60"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
