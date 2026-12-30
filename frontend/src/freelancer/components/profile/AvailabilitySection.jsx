import { AVAILABILITY_STATUSES, WORK_PREFERENCES } from '../../data/profileConstants.js';

const INPUT_CLASS =
  'mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100 disabled:bg-slate-50 disabled:text-slate-600';

export default function AvailabilitySection({ data, isEditing, errors, onChange }) {
  const handleField = (field, value) => {
    onChange('availability', { ...data, [field]: value });
  };

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
      <div className="mb-4">
        <h3 className="text-base font-semibold text-slate-900">Availability & Preferences</h3>
        <p className="text-xs text-slate-500">Let clients know when and how you prefer to work</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="availabilityStatus" className="block text-xs font-medium text-slate-700">
            Availability Status
          </label>
          <select
            id="availabilityStatus"
            value={data.status}
            disabled={!isEditing}
            onChange={(e) => handleField('status', e.target.value)}
            className={INPUT_CLASS}
          >
            {AVAILABILITY_STATUSES.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="workPreference" className="block text-xs font-medium text-slate-700">
            Work Preference
          </label>
          <select
            id="workPreference"
            value={data.workPreference}
            disabled={!isEditing}
            onChange={(e) => handleField('workPreference', e.target.value)}
            className={INPUT_CLASS}
          >
            {WORK_PREFERENCES.map((pref) => (
              <option key={pref} value={pref}>
                {pref}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="preferredWorkingHours" className="block text-xs font-medium text-slate-700">
            Preferred Working Hours
          </label>
          <input
            id="preferredWorkingHours"
            type="text"
            value={data.preferredWorkingHours}
            disabled={!isEditing}
            onChange={(e) => handleField('preferredWorkingHours', e.target.value)}
            placeholder="e.g. Mon–Fri, 9:00 AM – 6:00 PM IST"
            className={INPUT_CLASS}
          />
        </div>

        <div>
          <label htmlFor="hourlyRate" className="block text-xs font-medium text-slate-700">
            Expected Hourly Rate (USD, optional)
          </label>
          <input
            id="hourlyRate"
            type="number"
            min="0"
            max="10000"
            step="1"
            value={data.hourlyRate}
            disabled={!isEditing}
            onChange={(e) => handleField('hourlyRate', e.target.value)}
            placeholder="e.g. 40"
            className={INPUT_CLASS}
          />
          {errors.hourlyRate && (
            <p className="mt-1 text-xs text-rose-600">{errors.hourlyRate}</p>
          )}
        </div>
      </div>
    </section>
  );
}
