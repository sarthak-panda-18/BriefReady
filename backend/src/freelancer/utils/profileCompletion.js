/**
 * Computes freelancer profile completion across 6 meaningful sections.
 * Returned dynamically by the API and mirrored on the client for live editing feedback.
 */
export function calculateProfileCompletion(profile) {
  if (!profile) {
    return {
      percentage: 0,
      completedSections: [],
      remainingSections: [
        'Personal Information',
        'Professional Details',
        'Skills',
        'Areas of Interest',
        'Portfolio',
        'Availability',
      ],
      suggestions: ['Start by adding your personal information and contact details.'],
    };
  }

  const sections = [
    {
      name: 'Personal Information',
      complete: Boolean(
        profile.personalInfo?.fullName?.trim() &&
          profile.personalInfo?.email?.trim() &&
          (profile.personalInfo?.location?.trim() || profile.personalInfo?.phone?.trim())
      ),
      suggestion: 'Add your full name, email, and location or phone number.',
    },
    {
      name: 'Professional Details',
      complete: Boolean(
        profile.professionalDetails?.headline?.trim() &&
          profile.professionalDetails?.about?.trim() &&
          profile.professionalDetails?.experienceLevel
      ),
      suggestion: 'Write a clear professional headline and short About Me summary.',
    },
    {
      name: 'Skills',
      complete: Array.isArray(profile.skills) && profile.skills.length >= 3,
      suggestion: 'Add at least 3 technical skills to improve project matching.',
    },
    {
      name: 'Areas of Interest',
      complete: Array.isArray(profile.interests) && profile.interests.length >= 1,
      suggestion: 'Select at least 1 preferred project category.',
    },
    {
      name: 'Portfolio',
      complete: Array.isArray(profile.portfolio) && profile.portfolio.length >= 1,
      suggestion: 'Showcase at least 1 portfolio project to build client trust.',
    },
    {
      name: 'Availability',
      complete: Boolean(
        profile.availability?.status &&
          profile.availability?.workPreference &&
          profile.availability?.preferredWorkingHours?.trim()
      ),
      suggestion: 'Set your availability status, work preference, and working hours.',
    },
  ];

  const completedSections = sections.filter((s) => s.complete).map((s) => s.name);
  const remainingSections = sections.filter((s) => !s.complete).map((s) => s.name);
  const suggestions = sections.filter((s) => !s.complete).map((s) => s.suggestion);
  const percentage = Math.round((completedSections.length / sections.length) * 100);

  return {
    percentage,
    completedSections,
    remainingSections,
    suggestions,
  };
}
