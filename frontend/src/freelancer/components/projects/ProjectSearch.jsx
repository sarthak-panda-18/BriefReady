import Icon from '../common/Icons.jsx';
import { AnimatedSelect } from '../../../components/ui/AnimatedSelect.jsx';

export default function ProjectSearch({ value, sort, onSearchChange, onSortChange }) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
      <div className="relative flex-1">
        <Icon
          name="search"
          className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
        />
        <input
          type="search"
          value={value}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search by title, description, category, or skill..."
          aria-label="Search projects"
          className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 shadow-xs focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
        />
      </div>

      <div className="flex items-center gap-2">
        <label htmlFor="projectSort" className="shrink-0 text-xs font-medium text-slate-600">
          Sort by
        </label>
        <div className="w-48">
          <AnimatedSelect
            id="projectSort"
            value={sort}
            onChange={(val) => onSortChange(val)}
            options={[
              { value: 'recent', label: 'Most recent' },
              { value: 'best_match', label: 'Best match' },
              { value: 'budget_asc', label: 'Budget: Low to High' },
              { value: 'budget_desc', label: 'Budget: High to Low' },
            ]}
          />
        </div>
      </div>
    </div>
  );
}
