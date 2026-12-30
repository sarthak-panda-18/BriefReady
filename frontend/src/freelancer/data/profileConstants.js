export const EXPERIENCE_LEVELS = ['Beginner', 'Intermediate', 'Advanced', 'Expert'];

export const AVAILABILITY_STATUSES = ['Available', 'Busy', 'Unavailable'];

export const WORK_PREFERENCES = ['Remote', 'Hybrid', 'On-site'];

export const SKILL_CATEGORIES = [
  {
    name: 'Programming & Development',
    skills: [
      'React.js',
      'Node.js',
      'Python',
      'Java',
      'JavaScript',
      'TypeScript',
      'MongoDB',
      'Express.js',
      'Next.js',
      'Flutter',
      'PHP',
      'Spring Boot',
      'SQL',
      'API Development',
      'Tailwind CSS',
      'REST APIs',
      'PostgreSQL',
      'Git & GitHub',
      'Docker',
      'GraphQL',
      'AWS',
    ],
  },
  {
    name: 'Graphic Design & Creative',
    skills: [
      'Graphic Design',
      'Thumbnail Design',
      'Logo Design',
      'Poster Design',
      'Banner Design',
      'Brand Identity',
      'Canva',
      'Adobe Photoshop',
      'Adobe Illustrator',
      'Figma',
      'Social Media Design',
      'UI/UX Design',
      'Photo Editing',
    ],
  },
  {
    name: 'Video & Audio Production',
    skills: [
      'Video Editing',
      'YouTube Video Editing',
      'Short-form Video Editing',
      'Reels Editing',
      'Motion Graphics',
      'Animation',
      'Adobe Premiere Pro',
      'After Effects',
      'DaVinci Resolve',
      'Audio Editing',
      'Voice-over',
      'Podcast Editing',
    ],
  },
  {
    name: 'Digital Marketing',
    skills: [
      'SEO',
      'Social Media Marketing',
      'Instagram Marketing',
      'YouTube Marketing',
      'Email Marketing',
      'Google Ads',
      'Meta Ads',
      'Content Marketing',
      'Affiliate Marketing',
      'Lead Generation',
    ],
  },
  {
    name: 'Writing & Content',
    skills: [
      'Content Writing',
      'Copywriting',
      'Blog Writing',
      'Technical Writing',
      'Creative Writing',
      'Script Writing',
      'Proofreading',
      'Editing',
      'Documentation',
      'Translation',
    ],
  },
  {
    name: 'Data & AI',
    skills: [
      'Data Analysis',
      'Machine Learning',
      'Deep Learning',
      'Generative AI',
      'Prompt Engineering',
      'Data Visualization',
      'Excel',
      'Power BI',
      'Tableau',
      'Data Science',
      'Data Entry',
    ],
  },
  {
    name: 'Business & Professional Services',
    skills: [
      'Business Consulting',
      'Market Research',
      'Virtual Assistance',
      'Project Management',
      'Customer Support',
      'Financial Analysis',
      'Accounting',
      'Presentation Design',
      'HR Consulting',
      'Product Management',
    ],
  },
];

export const SUGGESTED_SKILLS = [
  ...new Set(SKILL_CATEGORIES.flatMap((category) => category.skills)),
];

export const INTEREST_CATEGORIES = [
  'Web & Software Development',
  'Mobile App Development',
  'Graphic Design & Branding',
  'Video Editing & Animation',
  'Social Media Management',
  'Digital Marketing & SEO',
  'Content Writing & Copywriting',
  'AI & Machine Learning',
  'Data Analytics',
  'UI/UX & Product Design',
  'Business & Consulting',
  'Virtual Assistance',
  'E-commerce Services',
  'Photography & Multimedia',
];

export function createEmptyProfileForm() {
  return {
    personalInfo: {
      fullName: '',
      email: '',
      phone: '',
      location: '',
      profilePicture: '',
    },
    professionalDetails: {
      headline: '',
      about: '',
      experienceLevel: 'Intermediate',
      yearsOfExperience: 0,
    },
    skills: [],
    interests: [],
    portfolio: [],
    availability: {
      status: 'Available',
      preferredWorkingHours: '',
      workPreference: 'Remote',
      hourlyRate: '',
    },
  };
}

export function profileToFormState(profile) {
  if (!profile) return createEmptyProfileForm();

  return {
    personalInfo: {
      fullName: profile.personalInfo?.fullName ?? '',
      email: profile.personalInfo?.email ?? '',
      phone: profile.personalInfo?.phone ?? '',
      location: profile.personalInfo?.location ?? '',
      profilePicture: profile.personalInfo?.profilePicture ?? '',
    },
    professionalDetails: {
      headline: profile.professionalDetails?.headline ?? '',
      about: profile.professionalDetails?.about ?? '',
      experienceLevel: profile.professionalDetails?.experienceLevel ?? 'Intermediate',
      yearsOfExperience: profile.professionalDetails?.yearsOfExperience ?? 0,
    },
    skills: Array.isArray(profile.skills) ? [...profile.skills] : [],
    interests: Array.isArray(profile.interests) ? [...profile.interests] : [],
    portfolio: Array.isArray(profile.portfolio)
      ? profile.portfolio.map((item) => ({
          _id: item._id,
          title: item.title ?? '',
          description: item.description ?? '',
          technologies: Array.isArray(item.technologies) ? [...item.technologies] : [],
          projectUrl: item.projectUrl ?? '',
          githubUrl: item.githubUrl ?? '',
          imageUrl: item.imageUrl ?? '',
          completionYear: item.completionYear ?? '',
          verificationStatus: item.verificationStatus ?? 'External Portfolio',
        }))
      : [],
    availability: {
      status: profile.availability?.status ?? 'Available',
      preferredWorkingHours: profile.availability?.preferredWorkingHours ?? '',
      workPreference: profile.availability?.workPreference ?? 'Remote',
      hourlyRate:
        profile.availability?.hourlyRate === null || profile.availability?.hourlyRate === undefined
          ? ''
          : profile.availability.hourlyRate,
    },
  };
}
