import { EXPERIENCE_LEVELS } from '../../data/profileConstants.js';

const INPUT_CLASS =
  'mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100 disabled:bg-slate-50 disabled:text-slate-600';

export default function ProfessionalDetailsSection({ data, isEditing, errors, onChange }) {
  const handleField = (field, value) => {
    onChange('professionalDetails', { ...data, [field]: value });
  };

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
      <div className="mb-4">
        <h3 className="text-base font-semibold text-slate-900">Professional Details</h3>
        <p className="text-xs text-slate-500">Describe your expertise and background</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor="headline" className="block text-xs font-medium text-slate-700">
            Professional Headline
          </label>
          <input
            id="headline"
            type="text"
            value={data.headline}
            disabled={!isEditing}
            onChange={(e) => handleField('headline', e.target.value)}
            placeholder="e.g. Full-Stack MERN Developer specializing in SaaS dashboards"
            className={INPUT_CLASS}
          />
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="about" className="block text-xs font-medium text-slate-700">
            About Me
          </label>
          <textarea
            id="about"
            rows={4}
            value={data.about}
            disabled={!isEditing}
            onChange={(e) => handleField('about', e.target.value)}
            placeholder="Share a concise overview of your experience, problem-solving approach, and the types of projects you enjoy."
            className={INPUT_CLASS}
          />
        </div>

        <div>
          <label htmlFor="experienceLevel" className="block text-xs font-medium text-slate-700">
            Experience Level
          </label>
          <select
            id="experienceLevel"
            value={data.experienceLevel}
            disabled={!isEditing}
            onChange={(e) => handleField('experienceLevel', e.target.value)}
            className={INPUT_CLASS}
          >
            {EXPERIENCE_LEVELS.map((level) => (
              <option key={level} value={level}>
                {level}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="yearsOfExperience" className="block text-xs font-medium text-slate-700">
            Years of Experience
          </label>
          <input
            id="yearsOfExperience"
            type="number"
            min="0"
            max="60"
            step="1"
            value={data.yearsOfExperience}
            disabled={!isEditing}
            onChange={(e) => handleField('yearsOfExperience', e.target.value)}
            className={INPUT_CLASS}
          />
          {errors.yearsOfExperience && (
            <p className="mt-1 text-xs text-rose-600">{errors.yearsOfExperience}</p>
          )}
        </div>
      </div>
    </section>
  );
}
