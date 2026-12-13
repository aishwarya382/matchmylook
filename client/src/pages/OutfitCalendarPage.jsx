import { useState } from 'react';
import { Calendar, Plus, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export default function OutfitCalendarPage() {
  const [plan, setPlan] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('matchmylook_week_plan') || '{}');
    } catch {
      return {};
    }
  });
  const [drafts, setDrafts] = useState({});

  const savePlan = (next) => {
    setPlan(next);
    localStorage.setItem('matchmylook_week_plan', JSON.stringify(next));
  };

  const handleAssign = (day) => {
    const text = (drafts[day] || '').trim();
    if (!text) return;
    savePlan({ ...plan, [day]: text });
    setDrafts((prev) => ({ ...prev, [day]: '' }));
    toast.success(`Planned outfit for ${day}`);
  };

  const handleRemove = (day) => {
    const next = { ...plan };
    delete next[day];
    savePlan(next);
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <div className="mb-8 text-center">
        <h1 className="font-editorial text-3xl font-semibold text-stone-900">
          Weekly Outfit Calendar
        </h1>
        <p className="mt-1.5 text-sm text-stone-500">
          Plan your saved looks across the week.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {DAYS.map((day) => (
          <div key={day} className="glass-panel flex flex-col justify-between rounded-2xl p-5">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#5C1A2A]">
                <Calendar className="h-4 w-4" />
                {day}
              </div>

              {plan[day] ? (
                <div className="mt-3 flex items-start justify-between gap-2 rounded-xl bg-amber-50/70 p-3">
                  <p className="text-sm font-medium text-stone-800">{plan[day]}</p>
                  <button
                    type="button"
                    onClick={() => handleRemove(day)}
                    aria-label={`Clear ${day}`}
                    className="text-stone-400 hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <p className="mt-3 text-xs text-stone-400">No outfit planned yet.</p>
              )}
            </div>

            <div className="mt-4 flex gap-2">
              <input
                type="text"
                placeholder="e.g. Navy Kurta & Loafers"
                value={drafts[day] || ''}
                onChange={(e) => setDrafts((prev) => ({ ...prev, [day]: e.target.value }))}
                className="w-full rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs text-stone-800"
              />
              <button
                type="button"
                onClick={() => handleAssign(day)}
                aria-label={`Add outfit for ${day}`}
                className="inline-flex items-center justify-center rounded-xl bg-[#5C1A2A] px-3 py-1.5 text-white"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
