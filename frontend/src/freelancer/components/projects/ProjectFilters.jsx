import { EXPERIENCE_LEVELS } from '../../data/profileConstants.js';

const INPUT_CLASS =
  'mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100';

export default function ProjectFilters({ filters, facets, onChange, onClear }) {
  const hasActiveFilters = Boolean(
    filters.category ||
      filters.skills ||
      filters.minBudget ||
      filters.maxBudget ||
      filters.experienceLevel ||
      filters.duration ||
      filters.projectType
  );

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-900">Filters</h3>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={onClear}
            className="text-xs font-medium text-indigo-600 hover:text-indigo-700"
          >
            Clear filters
          </button>
        )}
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
        <div className="xl:col-span-2">
          <label htmlFor="filterCategory" className="block text-[11px] font-medium text-slate-600">
            Category
          </label>
          <select
            id="filterCategory"
            value={filters.category}
            onChange={(e) => onChange('category', e.target.value)}
            className={INPUT_CLASS}
          >
            <option value="">All categories</option>
            {(facets.categories || []).map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="filterSkill" className="block text-[11px] font-medium text-slate-600">
            Skill
          </label>
          <select
            id="filterSkill"
            value={filters.skills}
            onChange={(e) => onChange('skills', e.target.value)}
            className={INPUT_CLASS}
          >
            <option value="">Any skill</option>
            {(facets.skills || []).map((skill) => (
              <option key={skill} value={skill}>
                {skill}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="filterMinBudget" className="block text-[11px] font-medium text-slate-600">
            Min budget ($)
          </label>
          <input
            id="filterMinBudget"
            type="number"
            min="0"
            value={filters.minBudget}
            onChange={(e) => onChange('minBudget', e.target.value)}
            placeholder="0"
            className={INPUT_CLASS}
          />
        </div>

        <div>
          <label htmlFor="filterMaxBudget" className="block text-[11px] font-medium text-slate-600">
            Max budget ($)
          </label>
          <input
            id="filterMaxBudget"
            type="number"
            min="0"
            value={filters.maxBudget}
            onChange={(e) => onChange('maxBudget', e.target.value)}
            placeholder="5000"
            className={INPUT_CLASS}
          />
        </div>

        <div>
          <label htmlFor="filterExperience" className="block text-[11px] font-medium text-slate-600">
            Experience
          </label>
          <select
            id="filterExperience"
            value={filters.experienceLevel}
            onChange={(e) => onChange('experienceLevel', e.target.value)}
            className={INPUT_CLASS}
          >
            <option value="">All levels</option>
            {EXPERIENCE_LEVELS.map((lvl) => (
              <option key={lvl} value={lvl}>
                {lvl}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="filterType" className="block text-[11px] font-medium text-slate-600">
            Project type
          </label>
          <select
            id="filterType"
            value={filters.projectType}
            onChange={(e) => onChange('projectType', e.target.value)}
            className={INPUT_CLASS}
          >
            <option value="">All types</option>
            <option value="Fixed Price">Fixed Price</option>
            <option value="Hourly">Hourly</option>
          </select>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <div className="w-full sm:w-48">
          <label htmlFor="filterDuration" className="block text-[11px] font-medium text-slate-600">
            Duration
          </label>
          <select
            id="filterDuration"
            value={filters.duration}
            onChange={(e) => onChange('duration', e.target.value)}
            className={INPUT_CLASS}
          >
            <option value="">Any duration</option>
            {(facets.durations || []).map((dur) => (
              <option key={dur} value={dur}>
                {dur}
              </option>
            ))}
          </select>
        </div>
      </div>
    </section>
  );
}
