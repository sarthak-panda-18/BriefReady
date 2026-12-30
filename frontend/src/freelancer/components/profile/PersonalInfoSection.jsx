const INPUT_CLASS =
  'mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100 disabled:bg-slate-50 disabled:text-slate-600';

export default function PersonalInfoSection({
  data,
  isEditing,
  isUploadingAvatar,
  errors,
  onChange,
  onUploadAvatar,
}) {
  const handleField = (field, value) => {
    onChange('personalInfo', { ...data, [field]: value });
  };

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
      <div className="mb-4">
        <h3 className="text-base font-semibold text-slate-900">Personal Information</h3>
        <p className="text-xs text-slate-500">Basic identity and contact details</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="fullName" className="block text-xs font-medium text-slate-700">
            Full Name <span className="text-rose-500">*</span>
          </label>
          <input
            id="fullName"
            type="text"
            value={data.fullName}
            disabled={!isEditing}
            onChange={(e) => handleField('fullName', e.target.value)}
            placeholder="e.g. Alex Morgan"
            className={INPUT_CLASS}
          />
          {errors.fullName && (
            <p className="mt-1 text-xs text-rose-600">{errors.fullName}</p>
          )}
        </div>

        <div>
          <label htmlFor="email" className="block text-xs font-medium text-slate-700">
            Email Address <span className="text-rose-500">*</span>
          </label>
          <input
            id="email"
            type="email"
            value={data.email}
            disabled={!isEditing}
            onChange={(e) => handleField('email', e.target.value)}
            placeholder="e.g. alex@example.com"
            className={INPUT_CLASS}
          />
          {errors.email && <p className="mt-1 text-xs text-rose-600">{errors.email}</p>}
        </div>

        <div>
          <label htmlFor="phone" className="block text-xs font-medium text-slate-700">
            Phone Number
          </label>
          <input
            id="phone"
            type="tel"
            value={data.phone}
            disabled={!isEditing}
            onChange={(e) => handleField('phone', e.target.value)}
            placeholder="e.g. +91 98765 43210"
            className={INPUT_CLASS}
          />
        </div>

        <div>
          <label htmlFor="location" className="block text-xs font-medium text-slate-700">
            Location
          </label>
          <input
            id="location"
            type="text"
            value={data.location}
            disabled={!isEditing}
            onChange={(e) => handleField('location', e.target.value)}
            placeholder="e.g. Bengaluru, India"
            className={INPUT_CLASS}
          />
        </div>

        <div className="sm:col-span-2">
          <label className="block text-xs font-medium text-slate-700">
            Profile Photo
          </label>
          <div className="mt-1.5 flex flex-wrap items-center gap-3">
            {data.profilePicture ? (
              <img
                src={data.profilePicture}
                alt={data.fullName || 'Profile preview'}
                className="h-12 w-12 rounded-xl border border-slate-200 object-cover"
              />
            ) : (
              <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 text-xs font-medium text-slate-400">
                No
              </div>
            )}

            <label
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium text-white transition-colors ${
                isUploadingAvatar
                  ? 'cursor-wait bg-indigo-400'
                  : 'cursor-pointer bg-slate-900 hover:bg-indigo-600'
              }`}
            >
              {isUploadingAvatar ? 'Uploading...' : 'Upload Photo'}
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

            {data.profilePicture && isEditing && (
              <button
                type="button"
                onClick={() => handleField('profilePicture', '')}
                className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50"
              >
                Remove
              </button>
            )}

            <span className="text-[11px] text-slate-500">
              PNG, JPG, WEBP, GIF · max 5 MB
            </span>
          </div>

          <input
            id="profilePicture"
            type="text"
            value={data.profilePicture}
            disabled={!isEditing}
            onChange={(e) => handleField('profilePicture', e.target.value)}
            placeholder="Or paste an image URL (https://example.com/avatar.jpg)"
            className={`${INPUT_CLASS} mt-2.5`}
          />
          {errors.profilePicture && (
            <p className="mt-1 text-xs text-rose-600">{errors.profilePicture}</p>
          )}
        </div>
      </div>
    </section>
  );
}
