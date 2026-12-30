import { useMemo } from 'react';
import { INTEREST_CATEGORIES } from '../../data/profileConstants.js';

export default function InterestsSection({ interests, isEditing, onChange }) {
  const toggleInterest = (category) => {
    if (!isEditing) return;
    const exists = interests.includes(category);
    const updated = exists
      ? interests.filter((item) => item !== category)
      : [...interests, category];
    onChange('interests', updated);
  };

  // Preserve any previously saved interest labels that are outside the current preset list
  const displayCategories = useMemo(() => {
    const extras = interests.filter((item) => !INTEREST_CATEGORIES.includes(item));
    return [...INTEREST_CATEGORIES, ...extras];
  }, [interests]);

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
      <div className="mb-4 flex items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold text-slate-900">Areas of Interest</h3>
          <p className="text-xs text-slate-500">
            Select preferred project categories across any industry
          </p>
        </div>
        {interests.length > 0 && (
          <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
            {interests.length} selected
          </span>
        )}
      </div>

      {!isEditing && interests.length === 0 ? (
        <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 px-4 py-5 text-center text-sm text-slate-500">
          No areas of interest selected yet.
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          {(isEditing ? displayCategories : interests).map((category) => {
            const selected = interests.includes(category);
            return (
              <button
                key={category}
                type="button"
                disabled={!isEditing}
                aria-pressed={selected}
                onClick={() => toggleInterest(category)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                  selected
                    ? 'border-indigo-300 bg-indigo-50 text-indigo-700 hover:bg-indigo-100'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                } disabled:cursor-default disabled:hover:bg-indigo-50`}
              >
                {category}
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
