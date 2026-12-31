import { AVAILABILITY_STATUSES, WORK_PREFERENCES } from '../../data/profileConstants.js';
import { AnimatedSelect } from '../../../components/ui/AnimatedSelect.jsx';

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
          <label htmlFor="availabilityStatus" className="mb-1.5 block text-xs font-medium text-slate-700">
            Availability Status
          </label>
          <AnimatedSelect
            id="availabilityStatus"
            value={data.status}
            disabled={!isEditing}
            onChange={(val) => handleField('status', val)}
            options={AVAILABILITY_STATUSES.map((s) => ({ value: s, label: s }))}
          />
        </div>

        <div>
          <label htmlFor="workPreference" className="mb-1.5 block text-xs font-medium text-slate-700">
            Work Preference
          </label>
          <AnimatedSelect
            id="workPreference"
            value={data.workPreference}
            disabled={!isEditing}
            onChange={(val) => handleField('workPreference', val)}
            options={WORK_PREFERENCES.map((p) => ({ value: p, label: p }))}
          />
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
