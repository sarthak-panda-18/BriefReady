import { EXPERIENCE_LEVELS } from '../../data/profileConstants.js';
import { AnimatedSelect } from '../../../components/ui/AnimatedSelect.jsx';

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
          <label htmlFor="filterCategory" className="mb-1 block text-[11px] font-medium text-slate-600">
            Category
          </label>
          <AnimatedSelect
            id="filterCategory"
            value={filters.category}
            onChange={(val) => onChange('category', val)}
            options={[
              { value: '', label: 'All categories' },
              ...(facets.categories || []).map((cat) => ({ value: cat, label: cat })),
            ]}
          />
        </div>

        <div>
          <label htmlFor="filterSkill" className="mb-1 block text-[11px] font-medium text-slate-600">
            Skill
          </label>
          <AnimatedSelect
            id="filterSkill"
            value={filters.skills}
            onChange={(val) => onChange('skills', val)}
            options={[
              { value: '', label: 'Any skill' },
              ...(facets.skills || []).map((skill) => ({ value: skill, label: skill })),
            ]}
          />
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
          <label htmlFor="filterExperience" className="mb-1 block text-[11px] font-medium text-slate-600">
            Experience
          </label>
          <AnimatedSelect
            id="filterExperience"
            value={filters.experienceLevel}
            onChange={(val) => onChange('experienceLevel', val)}
            options={[
              { value: '', label: 'All levels' },
              ...EXPERIENCE_LEVELS.map((lvl) => ({ value: lvl, label: lvl })),
            ]}
          />
        </div>

        <div>
          <label htmlFor="filterType" className="mb-1 block text-[11px] font-medium text-slate-600">
            Project type
          </label>
          <AnimatedSelect
            id="filterType"
            value={filters.projectType}
            onChange={(val) => onChange('projectType', val)}
            options={[
              { value: '', label: 'All types' },
              { value: 'Fixed Price', label: 'Fixed Price' },
              { value: 'Hourly', label: 'Hourly' },
            ]}
          />
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <div className="w-full sm:w-48">
          <label htmlFor="filterDuration" className="mb-1 block text-[11px] font-medium text-slate-600">
            Duration
          </label>
          <AnimatedSelect
            id="filterDuration"
            value={filters.duration}
            onChange={(val) => onChange('duration', val)}
            options={[
              { value: '', label: 'Any duration' },
              ...(facets.durations || []).map((dur) => ({ value: dur, label: dur })),
            ]}
          />
        </div>
      </div>
    </section>
  );
}
