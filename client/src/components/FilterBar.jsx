import { SlidersHorizontal } from 'lucide-react';
import {
  BUDGETS,
  GENDERS,
  OCCASIONS as BASE_OCCASIONS,
  STYLES,
} from '../constants/options';

export const OCCASIONS = [{ value: '', label: 'Auto-detect' }, ...BASE_OCCASIONS];
export { BUDGETS, GENDERS, STYLES };

export default function FilterBar({
  occasion,
  setOccasion,
  budget,
  setBudget,
  gender,
  setGender,
  stylePreference,
  setStylePreference,
  maxBudget,
  setMaxBudget,
  allowAutoDetect = true,
}) {
  const occasionOptions = allowAutoDetect
    ? OCCASIONS
    : OCCASIONS.filter((item) => item.value !== '');

  return (
    <div className="glass-panel space-y-5 rounded-3xl p-5 sm:p-6">
      <div>
        <div className="mb-2.5 flex items-center justify-between">
          <label className="text-xs font-semibold uppercase tracking-wider text-stone-500">
            Occasion
          </label>
          <SlidersHorizontal className="h-3.5 w-3.5 text-stone-400" />
        </div>
        <div className="flex flex-wrap gap-2">
          {occasionOptions.map((opt) => {
            const active = occasion === opt.value;
            return (
              <button
                key={opt.label}
                type="button"
                onClick={() => setOccasion(opt.value)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                  active
                    ? 'bg-stone-900 text-white shadow-sm'
                    : 'bg-sand text-stone-700 hover:bg-stone-200/80'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 border-t border-stone-100 pt-4 sm:grid-cols-3">
        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-stone-500">
            Style
          </label>
          <select
            value={stylePreference}
            onChange={(e) => setStylePreference(e.target.value)}
            className="w-full rounded-xl border border-stone-200 bg-[#FAF8F5] px-3 py-2 text-sm text-stone-800 focus:border-stone-900 focus:outline-none"
          >
            {STYLES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-stone-500">
            Budget
          </label>
          <select
            value={budget}
            onChange={(e) => setBudget(e.target.value)}
            className="w-full rounded-xl border border-stone-200 bg-[#FAF8F5] px-3 py-2 text-sm text-stone-800 focus:border-stone-900 focus:outline-none"
          >
            {BUDGETS.map((b) => (
              <option key={b.value} value={b.value}>
                {b.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-stone-500">
            For
          </label>
          <select
            value={gender}
            onChange={(e) => setGender(e.target.value)}
            className="w-full rounded-xl border border-stone-200 bg-[#FAF8F5] px-3 py-2 text-sm text-stone-800 focus:border-stone-900 focus:outline-none"
          >
            {GENDERS.map((g) => (
              <option key={g.value} value={g.value}>
                {g.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {typeof setMaxBudget === 'function' && (
        <div className="pt-1">
          <div className="mb-1.5 flex items-center justify-between">
            <label className="text-xs font-semibold uppercase tracking-wider text-stone-500">
              Max Budget
            </label>
            <span className="text-xs font-semibold text-stone-800">
              {maxBudget >= 5000 ? '₹5,000+' : `₹${Number(maxBudget || 2000).toLocaleString('en-IN')}`}
            </span>
          </div>
          <input
            type="range"
            min={300}
            max={5000}
            step={100}
            value={maxBudget ?? 2500}
            onChange={(e) => setMaxBudget(Number(e.target.value))}
            className="w-full accent-stone-900 cursor-pointer"
          />
          <div className="mt-1 flex justify-between text-[11px] text-stone-400">
            <span>₹300</span>
            <span>₹2,500</span>
            <span>₹5,000+</span>
          </div>
        </div>
      )}
    </div>
  );
}
