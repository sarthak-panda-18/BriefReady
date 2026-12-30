import Icon from '../common/Icons.jsx';

const AVAILABILITY_STYLES = {
  Available: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Busy: 'bg-amber-50 text-amber-700 border-amber-200',
  Unavailable: 'bg-slate-100 text-slate-600 border-slate-200',
};

export default function ProfileHeader({
  profile,
  hasSavedProfile,
  isEditing,
  isSaving,
  isUploadingAvatar,
  onUploadAvatar,
  onEdit,
  onCancel,
  onSave,
}) {
  const fullName = profile.personalInfo?.fullName?.trim() || 'Your Name';
  const headline =
    profile.professionalDetails?.headline?.trim() || 'Add a professional headline to stand out';
  const location = profile.personalInfo?.location?.trim();
  const avatarUrl = profile.personalInfo?.profilePicture?.trim();
  const availabilityStatus = profile.availability?.status || 'Available';

  const initials = fullName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('') || 'FL';

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4 min-w-0">
          <div className="relative shrink-0">
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={fullName}
                className="h-16 w-16 rounded-2xl border border-slate-200 object-cover sm:h-20 sm:w-20"
              />
            ) : (
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-600 text-xl font-semibold text-white sm:h-20 sm:w-20">
                {initials}
              </div>
            )}

            <label
              title="Upload profile photo"
              className="absolute -bottom-1.5 -right-1.5 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-xs transition-colors hover:bg-indigo-50 hover:text-indigo-600"
            >
              <Icon name={isUploadingAvatar ? 'clock' : 'edit'} className="h-3.5 w-3.5" />
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                className="hidden"
                disabled={isUploadingAvatar}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file && onUploadAvatar) onUploadAvatar(file);
                  e.target.value = '';
                }}
              />
            </label>
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="truncate text-xl font-semibold text-slate-900">{fullName}</h2>
              <span
                className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                  AVAILABILITY_STYLES[availabilityStatus] || AVAILABILITY_STYLES.Available
                }`}
              >
                {availabilityStatus}
              </span>
            </div>
            <p className="mt-1 truncate text-sm text-slate-600">{headline}</p>
            {location && (
              <p className="mt-1.5 inline-flex items-center gap-1 text-xs text-slate-500">
                <Icon name="mapPin" className="h-3.5 w-3.5" />
                {location}
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {isEditing ? (
            <>
              {hasSavedProfile && (
                <button
                  type="button"
                  onClick={onCancel}
                  disabled={isSaving}
                  className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50"
                >
                  Cancel
                </button>
              )}
              <button
                type="button"
                onClick={onSave}
                disabled={isSaving}
                className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-xs transition-colors hover:bg-indigo-700 disabled:opacity-60"
              >
                <Icon name="checkCircle" className="h-4 w-4" />
                {isSaving
                  ? 'Saving...'
                  : hasSavedProfile
                    ? 'Save Changes'
                    : 'Create Profile'}
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onEdit}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-xs transition-colors hover:bg-indigo-700"
            >
              <Icon name="edit" className="h-4 w-4" />
              Edit Profile
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
