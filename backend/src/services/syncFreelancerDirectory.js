import { Freelancer as ClientFreelancer } from '../models/Freelancer.js';
import { CLIENT_FIELDS } from '../constants/fields.js';

const FIELD_KEYWORDS = [
  {
    field: 'Video & Motion',
    keywords: [
      'video',
      'videeeditor',
      'editor',
      'editing',
      'motion',
      'animation',
      'after effects',
      'premiere',
      'davinci',
      'reels',
      'youtube',
      'tiktok',
      'film',
      'color grading',
      'vfx',
      '3d',
      'blender',
    ],
  },
  {
    field: 'Web Development',
    keywords: [
      'web',
      'frontend',
      'backend',
      'full-stack',
      'fullstack',
      'react',
      'next',
      'node',
      'express',
      'mongodb',
      'javascript',
      'typescript',
      'html',
      'css',
      'mern',
      'api',
      'saas',
      'software',
    ],
  },
  {
    field: 'UI/UX Design',
    keywords: [
      'ui',
      'ux',
      'figma',
      'product design',
      'wireframe',
      'prototype',
      'interaction design',
      'web design',
    ],
  },
  {
    field: 'Mobile Apps',
    keywords: ['mobile', 'ios', 'android', 'flutter', 'react native', 'swift', 'kotlin', 'app'],
  },
  {
    field: 'E-Commerce',
    keywords: ['ecommerce', 'e-commerce', 'shopify', 'woocommerce', 'magento', 'stripe', 'store'],
  },
  {
    field: 'AI & Automation',
    keywords: [
      'ai',
      'ml',
      'machine learning',
      'automation',
      'chatbot',
      'llm',
      'python',
      'data science',
      'zapier',
      'n8n',
    ],
  },
  {
    field: 'Copywriting & SEO',
    keywords: ['copywriting', 'writing', 'content', 'seo', 'blog', 'marketing', 'script'],
  },
  {
    field: 'Branding & Graphics',
    keywords: ['brand', 'logo', 'graphic', 'illustrator', 'photoshop', 'poster', 'thumbnail', 'canva'],
  },
];

const ACCENT_COLORS = ['#2563eb', '#7c3aed', '#0d9488', '#ea580c', '#dc2626', '#4f46e5', '#0f766e'];

function getInitials(name) {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'FR';
  return parts
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');
}

function pickAccentColor(seedStr) {
  let hash = 0;
  const s = String(seedStr || 'default');
  for (let i = 0; i < s.length; i += 1) {
    hash = (hash * 31 + s.charCodeAt(i)) >>> 0;
  }
  return ACCENT_COLORS[hash % ACCENT_COLORS.length];
}

export function mapInterestsToClientFields({ interests = [], headline = '', skills = [] }) {
  const matched = new Set();

  // Exact match against CLIENT_FIELDS first
  for (const item of interests) {
    const exact = CLIENT_FIELDS.find((f) => f.toLowerCase() === String(item || '').trim().toLowerCase());
    if (exact) matched.add(exact);
  }

  // Fuzzy keyword match across interests (highest priority)
  const interestText = interests.join(' ').toLowerCase();
  for (const entry of FIELD_KEYWORDS) {
    if (entry.keywords.some((kw) => interestText.includes(kw))) {
      matched.add(entry.field);
    }
  }

  // Fallback to headline + skills if interests didn't match anything
  if (matched.size === 0) {
    const combinedText = `${headline} ${skills.join(' ')}`.toLowerCase();
    for (const entry of FIELD_KEYWORDS) {
      if (entry.keywords.some((kw) => combinedText.includes(kw))) {
        matched.add(entry.field);
      }
    }
  }

  if (matched.size === 0) {
    matched.add(CLIENT_FIELDS[0]);
  }

  return Array.from(matched);
}

/**
 * Syncs a FreelancerProfile document into the client-facing Freelancer directory
 * so clients can discover, filter, and assign real registered freelancers.
 */
export async function syncFreelancerDirectory(profileDoc) {
  if (!profileDoc?.userId) return null;

  const fullName = profileDoc.personalInfo?.fullName?.trim() || 'Freelancer';
  const interests = profileDoc.interests || [];
  const headline =
    profileDoc.professionalDetails?.headline?.trim() ||
    (interests[0] ? `${interests[0]} Specialist` : 'Freelancer');
  const skills = profileDoc.skills || [];
  const fields = mapInterestsToClientFields({ interests, headline, skills });
  const primaryField = fields[0];

  const availabilityStatus = profileDoc.availability?.status || 'Available';
  const availabilityLabel =
    availabilityStatus === 'Available'
      ? 'Available now'
      : availabilityStatus === 'Busy'
        ? 'Limited availability'
        : 'Currently unavailable';

  const hourlyRateRaw = Number(profileDoc.availability?.hourlyRate);
  const hourlyRate = Number.isFinite(hourlyRateRaw) && hourlyRateRaw >= 1 ? hourlyRateRaw : 25;

  const pastWork = (profileDoc.portfolio || []).map((item) => ({
    title: item.title,
    summary: item.description || item.title,
    year: item.completionYear || new Date().getFullYear(),
    role: 'Freelancer',
    impact: item.verificationStatus === 'BriefReady Verified' ? 'BriefReady Verified' : '',
    liveUrl: item.projectUrl || item.githubUrl || '',
    tags: item.technologies || [],
  }));

  const firstPortfolioUrl =
    (profileDoc.portfolio || []).find((p) => p.projectUrl)?.projectUrl || '';

  return ClientFreelancer.findOneAndUpdate(
    { userId: profileDoc.userId },
    {
      $set: {
        userId: profileDoc.userId,
        name: fullName,
        headline,
        field: primaryField,
        fields,
        skills,
        hourlyRate,
        location: profileDoc.personalInfo?.location?.trim() || 'Remote',
        availability: availabilityLabel,
        avatarInitials: getInitials(fullName),
        accentColor: pickAccentColor(profileDoc.userId),
        portfolioUrl: firstPortfolioUrl,
        pastWork,
      },
      $setOnInsert: {
        rating: 0,
        completedWorks: 0,
      },
    },
    { upsert: true, returnDocument: 'after' }
  );
}

export async function removeFreelancerFromDirectory(userId) {
  if (!userId) return;
  await ClientFreelancer.findOneAndDelete({ userId });
}
