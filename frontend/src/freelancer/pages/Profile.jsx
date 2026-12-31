import { useEffect, useMemo, useState } from 'react';
import { setDefaultCurrency as applyGlobalCurrency } from '../../constants/catalog.js';
import PageHeader from '../components/common/PageHeader.jsx';
import ProfileHeader from '../components/profile/ProfileHeader.jsx';
import ProfileCompletionCard from '../components/profile/ProfileCompletionCard.jsx';
import PersonalInfoSection from '../components/profile/PersonalInfoSection.jsx';
import ProfessionalDetailsSection from '../components/profile/ProfessionalDetailsSection.jsx';
import SkillsSection from '../components/profile/SkillsSection.jsx';
import InterestsSection from '../components/profile/InterestsSection.jsx';
import PortfolioSection from '../components/profile/PortfolioSection.jsx';
import AvailabilitySection from '../components/profile/AvailabilitySection.jsx';
import ProfileToast from '../components/profile/ProfileToast.jsx';
import ReviewSummaryCard from '../components/reviews/ReviewSummaryCard.jsx';
import MemberTicketCard from '../../components/ui/MemberTicketCard.jsx';
import ProfileStatsSidebar from '../../components/ui/ProfileStatsSidebar.jsx';
import {
  fetchFreelancerProfile,
  createFreelancerProfile,
  updateFreelancerProfile,
  uploadProfileAvatar,
} from '../services/profileService.js';
import { fetchFreelancerRatingSummary } from '../services/reviewService.js';
import {
  createEmptyProfileForm,
  profileToFormState,
} from '../data/profileConstants.js';
import { calculateProfileCompletion } from '../utils/profileCompletion.js';
import { useFreelancerAuth } from '../context/FreelancerAuthContext.jsx';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const URL_REGEX = /^https?:\/\/.+/i;

function validateProfile(form) {
  const errors = {};

  if (!form.personalInfo.fullName.trim()) {
    errors.fullName = 'Full name is required.';
  }

  if (!form.personalInfo.email.trim()) {
    errors.email = 'Email address is required.';
  } else if (!EMAIL_REGEX.test(form.personalInfo.email.trim())) {
    errors.email = 'Please enter a valid email address.';
  }

  if (
    form.personalInfo.profilePicture.trim() &&
    !URL_REGEX.test(form.personalInfo.profilePicture.trim()) &&
    !/^\/api\/freelancer\/profile\/avatar\/[\w.\-]+$/i.test(
      form.personalInfo.profilePicture.trim()
    )
  ) {
    errors.profilePicture = 'Enter a valid http(s) image URL or upload a photo.';
  }

  const years = Number(form.professionalDetails.yearsOfExperience);
  if (Number.isNaN(years) || years < 0 || years > 60) {
    errors.yearsOfExperience = 'Years of experience must be between 0 and 60.';
  }

  if (form.availability.hourlyRate !== '' && form.availability.hourlyRate !== null) {
    const rate = Number(form.availability.hourlyRate);
    if (Number.isNaN(rate) || rate < 0 || rate > 10000) {
      errors.hourlyRate = 'Hourly rate must be between 0 and 10,000.';
    }
  }

  return errors;
}

export default function Profile() {
  const { user, getAccessToken } = useFreelancerAuth();

  const [savedProfile, setSavedProfile] = useState(null);
  const [formState, setFormState] = useState(createEmptyProfileForm());
  const [defaultCurrency, setDefaultCurrency] = useState(user?.defaultCurrency || '');
  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [errors, setErrors] = useState({});
  const [toast, setToast] = useState(null);
  const [mode, setMode] = useState('single-profile-dev');
  const [ratingSummary, setRatingSummary] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    const token = getAccessToken?.() || undefined;

    setIsLoading(true);
    Promise.all([
      fetchFreelancerProfile({ token, signal: controller.signal }),
      fetchFreelancerRatingSummary('current', { token, signal: controller.signal }),
    ])
      .then(([res, ratingRes]) => {
        const fetched = res?.data?.profile || null;
        setMode(res?.data?.mode || 'single-profile-dev');
        setSavedProfile(fetched);
        const initial = profileToFormState(fetched);
        if (!initial.personalInfo.fullName && user?.name) {
          initial.personalInfo.fullName = user.name;
        }
        if (!initial.personalInfo.email && user?.email) {
          initial.personalInfo.email = user.email;
        }
        setFormState(initial);
        setRatingSummary(ratingRes?.data || null);
        // Keep profile editable by default so all fields and dropdowns are immediately accessible (like Client Profile)
        setIsEditing(true);
      })
      .catch((err) => {
        if (err.name !== 'AbortError') {
          setToast({
            type: 'error',
            message: err.message || 'Failed to load profile from the server.',
          });
        }
      })
      .finally(() => {
        setIsLoading(false);
      });

    return () => controller.abort();
  }, [getAccessToken, user?.name, user?.email]);

  const liveCompletion = useMemo(
    () => calculateProfileCompletion(isEditing ? formState : savedProfile || formState),
    [isEditing, formState, savedProfile]
  );

  const handleSectionChange = (section, value) => {
    setFormState((prev) => ({
      ...prev,
      [section]: value,
    }));
    if (Object.keys(errors).length > 0) {
      setErrors({});
    }
  };

  const handleEdit = () => {
    setFormState(profileToFormState(savedProfile));
    setErrors({});
    setToast(null);
    setIsEditing(true);
  };

  const handleCancel = () => {
    setFormState(profileToFormState(savedProfile));
    setErrors({});
    setIsEditing(false);
  };

  const handleUploadAvatar = async (file) => {
    setIsUploadingAvatar(true);
    setToast(null);
    try {
      const token = getAccessToken?.() || undefined;
      const res = await uploadProfileAvatar(file, { token });
      const newUrl = res?.data?.profilePicture || '';
      const updatedProfile = res?.data?.profile || null;
      if (updatedProfile) {
        setSavedProfile(updatedProfile);
      }
      setFormState((prev) => ({
        ...prev,
        personalInfo: {
          ...prev.personalInfo,
          profilePicture: newUrl,
        },
      }));
      window.dispatchEvent(new CustomEvent('br-avatar-updated', { detail: newUrl }));
      setToast({
        type: 'success',
        message: 'Profile photo updated.',
      });
    } catch (err) {
      setToast({
        type: 'error',
        message: err.message || 'Failed to upload profile photo.',
      });
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  const handleSave = async () => {
    const validationErrors = validateProfile(formState);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      setToast({
        type: 'error',
        message: 'Please fix the highlighted validation errors before saving.',
      });
      return;
    }

    setIsSaving(true);
    setToast(null);
    setErrors({});

    try {
      const token = getAccessToken?.() || undefined;
      const res = savedProfile
        ? await updateFreelancerProfile(formState, { token })
        : await createFreelancerProfile(formState, { token });

      const persisted = res?.data?.profile || null;
      setSavedProfile(persisted);
      setFormState(profileToFormState(persisted));
      setIsEditing(false);
      await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ defaultCurrency }),
      }).catch(() => {});
      applyGlobalCurrency(defaultCurrency);
      window.dispatchEvent(
        new CustomEvent('br-avatar-updated', {
          detail: persisted?.personalInfo?.profilePicture || '',
        })
      );
      setToast({
        type: 'success',
        message: savedProfile
          ? 'Profile updated.'
          : 'Freelancer profile created.',
      });
    } catch (err) {
      setToast({
        type: 'error',
        message: err.message || 'Failed to save profile. Please try again.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="My Profile"
          description="Loading your freelancer profile from MongoDB..."
        />
        <div className="h-32 animate-pulse rounded-2xl border border-slate-200 bg-white" />
        <div className="h-44 animate-pulse rounded-xl border border-slate-200 bg-white" />
        <div className="h-64 animate-pulse rounded-xl border border-slate-200 bg-white" />
      </div>
    );
  }

  return (
    <div className="br-profile-shell space-y-6">
      <PageHeader
        title="My Profile"
        description="Your customizable BriefReady pass, statistics, skills, and portfolio."
      />

      <ProfileToast toast={toast} onDismiss={() => setToast(null)} />

      {/* Top Bento Hero Row: Identity Card (Left) + 3D Member Pass (Right) */}
      <div className="br-prof-bento-top">
        <div className="br-prof-top-left">
          <ProfileHeader
            profile={formState}
            hasSavedProfile={Boolean(savedProfile)}
            isEditing={isEditing}
            isSaving={isSaving}
            isUploadingAvatar={isUploadingAvatar}
            onUploadAvatar={handleUploadAvatar}
            onEdit={handleEdit}
            onCancel={handleCancel}
            onSave={handleSave}
          />
          <ProfileStatsSidebar
            role="freelancer"
            completionPercent={liveCompletion?.percentage ?? 0}
            missingItems={liveCompletion?.remainingSections || []}
            strikes={user?.strikes || 0}
            stats={[
              { label: 'Portfolio works', value: formState.portfolio.length },
              { label: 'Skills listed', value: formState.skills.length },
              { label: 'Avg. rating', value: ratingSummary?.averageRating ? `${Number(ratingSummary.averageRating).toFixed(1)} ★` : 'New' },
              { label: 'Reviews', value: ratingSummary?.totalReviews || 0 },
            ]}
          />
        </div>

        <div className="br-prof-top-right">
          <MemberTicketCard
            role="freelancer"
            name={formState.personalInfo.fullName || user?.name}
            subtitle={formState.professionalDetails.headline || 'Freelancer on BriefReady'}
            location={formState.personalInfo.location || 'Remote'}
            avatarUrl={formState.personalInfo.profilePicture}
            projectsCount={formState.portfolio.length}
            completedCount={ratingSummary?.totalReviews || 0}
            skills={formState.skills}
            strikes={user?.strikes || 0}
            rating={ratingSummary?.averageRating || null}
            storageKey={`br_ticket_freelancer_${user?.id || 'me'}`}
          />
        </div>
      </div>

      {/* Symmetrical 2-Column Bento Grid for Details */}
      <div className="br-prof-bento-grid">
        <PersonalInfoSection
          data={formState.personalInfo}
          defaultCurrency={defaultCurrency}
          onCurrencyChange={setDefaultCurrency}
          isEditing={isEditing}
          isUploadingAvatar={isUploadingAvatar}
          errors={errors}
          onChange={handleSectionChange}
          onUploadAvatar={handleUploadAvatar}
        />

        <ProfessionalDetailsSection
          data={formState.professionalDetails}
          isEditing={isEditing}
          errors={errors}
          onChange={handleSectionChange}
        />

        <SkillsSection
          skills={formState.skills}
          isEditing={isEditing}
          onChange={handleSectionChange}
        />

        <AvailabilitySection
          data={formState.availability}
          isEditing={isEditing}
          errors={errors}
          onChange={handleSectionChange}
        />

        <InterestsSection
          interests={formState.interests}
          isEditing={isEditing}
          onChange={handleSectionChange}
        />

        <ReviewSummaryCard summary={ratingSummary} />
      </div>

      {/* Full-width Portfolio Showcase */}
      <PortfolioSection
        portfolio={formState.portfolio}
        isEditing={isEditing}
        onChange={handleSectionChange}
      />

      {/* Bottom action bar while editing */}
      {isEditing && (
        <div className="flex flex-col-reverse gap-2.5 rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:justify-end">
          {savedProfile && (
            <button
              type="button"
              onClick={handleCancel}
              disabled={isSaving}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              Cancel
            </button>
          )}
          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving}
            className="rounded-lg bg-indigo-600 px-5 py-2 text-sm font-medium text-white shadow-xs hover:bg-indigo-700 disabled:opacity-60"
          >
            {isSaving
              ? 'Saving...'
              : savedProfile
                ? 'Save Changes'
                : 'Create Profile'}
          </button>
        </div>
      )}
    </div>
  );
}
