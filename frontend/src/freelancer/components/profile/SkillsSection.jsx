import { useMemo, useState } from 'react';
import Icon from '../common/Icons.jsx';
import { SKILL_CATEGORIES } from '../../data/profileConstants.js';

export default function SkillsSection({ skills, isEditing, onChange }) {
  const [query, setQuery] = useState('');
  const [duplicateNotice, setDuplicateNotice] = useState('');
  const [expandedCategories, setExpandedCategories] = useState(() =>
    new Set([SKILL_CATEGORIES[0].name])
  );

  const normalizedSelected = useMemo(
    () => new Set(skills.map((s) => s.toLowerCase())),
    [skills]
  );

  const addSkill = (rawSkill) => {
    const trimmed = String(rawSkill || '').trim();
    if (!trimmed) return;

    if (normalizedSelected.has(trimmed.toLowerCase())) {
      setDuplicateNotice(`"${trimmed}" is already added.`);
      return;
    }

    setDuplicateNotice('');
    onChange('skills', [...skills, trimmed]);
    setQuery('');
  };

  const removeSkill = (skillToRemove) => {
    onChange(
      'skills',
      skills.filter((s) => s !== skillToRemove)
    );
  };

  const toggleCategory = (categoryName) => {
    setExpandedCategories((prev) => {
      const next = new Set(prev);
      if (next.has(categoryName)) {
        next.delete(categoryName);
      } else {
        next.add(categoryName);
      }
      return next;
    });
  };

  const lowerQuery = query.trim().toLowerCase();
  const isSearching = Boolean(lowerQuery);

  const filteredCategories = useMemo(() => {
    return SKILL_CATEGORIES.map((category) => ({
      name: category.name,
      availableSkills: category.skills.filter((skill) => {
        const matches = !lowerQuery || skill.toLowerCase().includes(lowerQuery);
        return matches;
      }),
    })).filter((category) => category.availableSkills.length > 0);
  }, [lowerQuery]);

  const totalMatches = filteredCategories.reduce(
    (acc, category) => acc + category.availableSkills.length,
    0
  );

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addSkill(query);
    }
  };

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
      <div className="mb-4 flex items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold text-slate-900">Skills</h3>
          <p className="text-xs text-slate-500">
            Search across industries, browse categories, or add your own custom skills
          </p>
        </div>
        {skills.length > 0 && (
          <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
            {skills.length} selected
          </span>
        )}
      </div>

      {/* Selected skills */}
      {skills.length === 0 ? (
        <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 px-4 py-5 text-center text-sm text-slate-500">
          No skills added yet.{isEditing ? ' Search, expand a category, or type a custom skill below.' : ''}
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          {skills.map((skill) => (
            <span
              key={skill}
              className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700"
            >
              {skill}
              {isEditing && (
                <button
                  type="button"
                  onClick={() => removeSkill(skill)}
                  className="rounded-full p-0.5 text-indigo-500 transition-colors hover:bg-indigo-100 hover:text-indigo-800"
                  aria-label={`Remove ${skill}`}
                >
                  <Icon name="x" className="h-3 w-3" />
                </button>
              )}
            </span>
          ))}
        </div>
      )}

      {/* Search, custom add & categorized picker */}
      {isEditing && (
        <div className="mt-4 space-y-3 border-t border-slate-100 pt-4">
          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative flex-1">
              <Icon
                name="search"
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              />
              <input
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setDuplicateNotice('');
                }}
                onKeyDown={handleKeyDown}
                placeholder="Search skills or type a custom skill (e.g. Canva, SEO, React.js)"
                className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
              />
            </div>
            <button
              type="button"
              onClick={() => addSkill(query)}
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-800"
            >
              <Icon name="plus" className="h-4 w-4" />
              Add Skill
            </button>
          </div>

          {duplicateNotice && (
            <p className="text-xs text-amber-700">{duplicateNotice}</p>
          )}

          {isSearching && (
            <p className="text-xs text-slate-500">
              {totalMatches > 0
                ? `Showing ${totalMatches} matching skill${totalMatches === 1 ? '' : 's'} across ${filteredCategories.length} categor${filteredCategories.length === 1 ? 'y' : 'ies'}.`
                : `No predefined match for "${query.trim()}". Click "Add Skill" or press Enter to add it as a custom skill.`}
            </p>
          )}

          {/* Expandable category sections */}
          <div className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200">
            {filteredCategories.map((category) => {
              const isOpen = isSearching || expandedCategories.has(category.name);
              const selectedInCategory = category.availableSkills.filter((skill) =>
                normalizedSelected.has(skill.toLowerCase())
              ).length;

              return (
                <div key={category.name} className="bg-white">
                  <button
                    type="button"
                    onClick={() => toggleCategory(category.name)}
                    aria-expanded={isOpen}
                    className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-slate-50"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="truncate text-sm font-medium text-slate-800">
                        {category.name}
                      </span>
                      {selectedInCategory > 0 && (
                        <span className="shrink-0 rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700">
                          {selectedInCategory} added
                        </span>
                      )}
                    </div>
                    <div className="flex shrink-0 items-center gap-2 text-xs text-slate-500">
                      <span>{category.availableSkills.length}</span>
                      <Icon
                        name="chevronDown"
                        className={`h-4 w-4 text-slate-400 transition-transform ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </div>
                  </button>

                  {isOpen && (
                    <div className="flex flex-wrap gap-1.5 border-t border-slate-100 bg-slate-50/60 px-4 py-3">
                      {category.availableSkills.map((skill) => {
                        const isSelected = normalizedSelected.has(skill.toLowerCase());
                        return (
                          <button
                            key={`${category.name}-${skill}`}
                            type="button"
                            onClick={() => (isSelected ? removeSkill(skill) : addSkill(skill))}
                            className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                              isSelected
                                ? 'border-indigo-300 bg-indigo-50 text-indigo-700 hover:bg-indigo-100'
                                : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700'
                            }`}
                          >
                            <Icon name={isSelected ? 'checkCircle' : 'plus'} className="h-3 w-3" />
                            {skill}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
