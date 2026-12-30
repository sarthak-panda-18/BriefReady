import { env } from '../config/env.js';
import { connectDB, disconnectDB } from '../config/db.js';
import Project from '../models/Project.js';

/**
 * Idempotent development seed script for multi-industry BriefReady projects.
 *
 * All seeded records are marked with `isSeeded: true` and a unique `seedKey`,
 * so running this script multiple times will update existing seed records
 * without creating duplicates or touching real client-created projects.
 *
 * Note: `structuredBrief` is intentionally left as `null` on seeded projects
 * because no client-approved AI requirement-analysis brief exists yet.
 */
const SEED_PROJECTS = [
  {
    seedKey: 'seed-web-saas-dashboard',
    title: 'SaaS Analytics Dashboard Development',
    description:
      'Build a responsive customer analytics dashboard for a B2B SaaS platform. Users should be able to filter metrics by date range, export CSV summaries, and view team activity across workspaces.',
    category: 'Web & Software Development',
    requiredSkills: ['React.js', 'Node.js', 'MongoDB', 'Tailwind CSS', 'REST APIs'],
    budget: { min: 1800, max: 2800, currency: 'USD' },
    duration: '3–4 weeks',
    experienceLevel: 'Intermediate',
    projectType: 'Fixed Price',
    clientInformation: { name: 'Karan Mehta', company: 'MetricFlow Labs', location: 'Bengaluru, India', projectsPosted: 5 },
    requirements: [
      'Responsive dashboard compatible with desktop, tablet, and mobile.',
      'REST API integration for workspace metrics and date-range filters.',
      'CSV export feature for summary reports.',
      'Clean, maintainable React component architecture.',
    ],
    deliverables: [
      'Complete frontend dashboard UI built with React and Tailwind CSS',
      'Express + MongoDB endpoints for analytics aggregation',
      'Deployment guide and documentation',
    ],
    timeline: [
      { title: 'UI Shell & API Contract', due: 'Week 1', description: 'Finalize layout and endpoint schemas.' },
      { title: 'Charts, Filters & Backend', due: 'Week 2–3', description: 'Connect live MongoDB queries and filters.' },
      { title: 'QA & Handoff', due: 'Week 4', description: 'Bug fixes, responsive polish, and docs.' },
    ],
    structuredBrief: null,
    status: 'OPEN',
  },
  {
    seedKey: 'seed-mobile-flutter-booking',
    title: 'Cross-Platform Appointment Booking App',
    description:
      'Develop a clean mobile app for a salon and wellness studio allowing customers to browse services, book time slots, and receive booking reminders.',
    category: 'Mobile App Development',
    requiredSkills: ['Flutter', 'API Development', 'UI/UX Design', 'SQL'],
    budget: { min: 2200, max: 3500, currency: 'USD' },
    duration: '1–2 months',
    experienceLevel: 'Advanced',
    projectType: 'Fixed Price',
    clientInformation: { name: 'Elena Brooks', company: 'Serene Studio', location: 'Austin, USA', projectsPosted: 3 },
    requirements: [
      'iOS and Android builds from a single Flutter codebase.',
      'Service catalog with pricing and duration display.',
      'Slot booking calendar preventing double bookings.',
    ],
    deliverables: [
      'Flutter source code repository',
      'Android APK and iOS TestFlight build instructions',
      'API integration layer',
    ],
    timeline: [
      { title: 'Navigation & Screens', due: 'Week 2', description: 'Implement core browsing and auth views.' },
      { title: 'Booking Flow', due: 'Week 4', description: 'Calendar selection and API integration.' },
      { title: 'Testing & Release Prep', due: 'Week 6', description: 'Device QA and handoff.' },
    ],
    structuredBrief: null,
    status: 'OPEN',
  },
  {
    seedKey: 'seed-graphic-brand-identity',
    title: 'Complete Brand Identity & Logo Package',
    description:
      'Create a fresh visual identity for an eco-friendly skincare startup launching online. Looking for a timeless wordmark, color palette, typography pairing, and social media starter kit.',
    category: 'Graphic Design & Branding',
    requiredSkills: ['Brand Identity', 'Logo Design', 'Adobe Illustrator', 'Canva', 'Social Media Design'],
    budget: { min: 550, max: 900, currency: 'USD' },
    duration: '2–3 weeks',
    experienceLevel: 'Intermediate',
    projectType: 'Fixed Price',
    clientInformation: { name: 'Nisha Kapoor', company: 'Verdant Botanics', location: 'Mumbai, India', projectsPosted: 2 },
    requirements: [
      '3 initial logo concepts with up to 2 revision rounds.',
      'Primary and secondary color palette with hex/CMYK codes.',
      'Editable Canva templates for Instagram posts and stories.',
    ],
    deliverables: [
      'Logo suite (SVG, PNG, PDF)',
      'Brand guidelines PDF document',
      '10 editable Canva social media templates',
    ],
    timeline: [
      { title: 'Moodboard & Concepts', due: 'Day 5', description: 'Present visual direction and 3 logo drafts.' },
      { title: 'Refinements', due: 'Day 12', description: 'Apply client feedback on selected concept.' },
      { title: 'Final Assets', due: 'Day 18', description: 'Deliver full kit and brand guidelines.' },
    ],
    structuredBrief: null,
    status: 'OPEN',
  },
  {
    seedKey: 'seed-thumbnail-youtube-pack',
    title: 'Monthly YouTube Thumbnail Design Pack',
    description:
      'Seeking a creative thumbnail designer to craft high-click-through thumbnails for a tech and productivity YouTube channel publishing 3 videos per week.',
    category: 'Graphic Design & Branding',
    requiredSkills: ['Thumbnail Design', 'Adobe Photoshop', 'Graphic Design', 'Photo Editing'],
    budget: { min: 250, max: 450, currency: 'USD' },
    duration: '1–2 weeks',
    experienceLevel: 'Beginner',
    projectType: 'Fixed Price',
    clientInformation: { name: 'Daniel Cho', company: 'FocusLab Media', location: 'Toronto, Canada', projectsPosted: 9 },
    requirements: [
      '12 thumbnails per month (1280x720 JPG/PNG under 2MB).',
      'Consistent channel typography and visual hierarchy.',
      '24–48 hour turnaround per thumbnail after script title is shared.',
    ],
    deliverables: [
      '12 high-resolution YouTube thumbnails',
      'Layered PSD source files',
    ],
    timeline: [
      { title: 'Trial Batch (3 Thumbnails)', due: 'Day 4', description: 'Align on visual style.' },
      { title: 'Full Monthly Pack', due: 'Day 14', description: 'Deliver remaining 9 thumbnails.' },
    ],
    structuredBrief: null,
    status: 'OPEN',
  },
  {
    seedKey: 'seed-video-shortform-reels',
    title: 'YouTube Shorts & Instagram Reels Editing',
    description:
      'Edit raw founder podcast clips into engaging 30–60 second vertical videos with dynamic captions, subtle motion graphics, clean audio, and strong opening hooks.',
    category: 'Video Editing & Animation',
    requiredSkills: ['Short-form Video Editing', 'Reels Editing', 'Video Editing', 'Adobe Premiere Pro', 'Motion Graphics'],
    budget: { min: 400, max: 750, currency: 'USD' },
    duration: '2–3 weeks',
    experienceLevel: 'Intermediate',
    projectType: 'Fixed Price',
    clientInformation: { name: 'Rachel Greenwald', company: 'GrowthWave Podcast', location: 'London, UK', projectsPosted: 6 },
    requirements: [
      '15 vertical clips (9:16, 1080x1920) from provided raw recordings.',
      'Animated burned-in captions matching brand colors.',
      'Balanced audio levels and subtle background music.',
    ],
    deliverables: [
      '15 exported MP4 vertical videos ready for upload',
      'Project template file for future consistency',
    ],
    timeline: [
      { title: 'Sample Edit (2 Clips)', due: 'Day 4', description: 'Approve pacing and caption style.' },
      { title: 'Batch Delivery', due: 'Day 16', description: 'Deliver remaining 13 edited reels.' },
    ],
    structuredBrief: null,
    status: 'OPEN',
  },
  {
    seedKey: 'seed-digital-marketing-seo',
    title: 'Technical SEO Audit & Content Growth Plan',
    description:
      'Perform a full SEO audit for an online learning platform and build a 90-day keyword and content strategy to grow organic student sign-ups.',
    category: 'Digital Marketing & SEO',
    requiredSkills: ['SEO', 'Content Marketing', 'Google Ads', 'Data Analysis'],
    budget: { min: 600, max: 1100, currency: 'USD' },
    duration: '2–3 weeks',
    experienceLevel: 'Intermediate',
    projectType: 'Fixed Price',
    clientInformation: { name: 'Arjun Nair', company: 'SkillBridge Academy', location: 'Kochi, India', projectsPosted: 4 },
    requirements: [
      'Identify crawl issues, broken links, and on-page SEO gaps.',
      'Keyword research covering 30 high-intent educational topics.',
      'Prioritized 90-day action roadmap for the content team.',
    ],
    deliverables: [
      'Comprehensive SEO audit report (PDF/Notion)',
      'Keyword opportunity spreadsheet',
      '90-day organic growth roadmap',
    ],
    timeline: [
      { title: 'Technical Audit', due: 'Week 1', description: 'Analyze site health and speed.' },
      { title: 'Keyword & Roadmap Plan', due: 'Week 2–3', description: 'Deliver final strategy deck.' },
    ],
    structuredBrief: null,
    status: 'OPEN',
  },
  {
    seedKey: 'seed-writing-saas-copy',
    title: 'SaaS Website Copywriting & Blog Series',
    description:
      'Write clear, conversion-focused landing page copy for a new project management tool along with 4 SEO-friendly blog articles aimed at startup teams.',
    category: 'Content Writing & Copywriting',
    requiredSkills: ['Copywriting', 'Content Writing', 'Blog Writing', 'SEO', 'Editing'],
    budget: { min: 500, max: 850, currency: 'USD' },
    duration: '2–3 weeks',
    experienceLevel: 'Intermediate',
    projectType: 'Fixed Price',
    clientInformation: { name: 'Liam O’Connor', company: 'Sprintly HQ', location: 'Dublin, Ireland', projectsPosted: 3 },
    requirements: [
      'Homepage, Pricing, and Features page copy.',
      '4 blog posts (1,000–1,200 words each) optimized for target keywords.',
      'Consistent, friendly B2B brand voice.',
    ],
    deliverables: [
      'Edited website copy doc with CTA variations',
      '4 publish-ready blog articles',
    ],
    timeline: [
      { title: 'Messaging & Landing Page', due: 'Week 1', description: 'Draft core web copy.' },
      { title: 'Blog Articles', due: 'Week 2–3', description: 'Deliver 4 SEO blog posts.' },
    ],
    structuredBrief: null,
    status: 'OPEN',
  },
  {
    seedKey: 'seed-data-powerbi-dashboard',
    title: 'Sales Performance Power BI Dashboard',
    description:
      'Transform monthly Excel sales exports into an interactive Power BI dashboard tracking revenue, regional trends, product margins, and quarterly targets.',
    category: 'Data Analytics',
    requiredSkills: ['Power BI', 'Excel', 'Data Analysis', 'Data Visualization', 'SQL'],
    budget: { min: 700, max: 1300, currency: 'USD' },
    duration: '1–2 weeks',
    experienceLevel: 'Intermediate',
    projectType: 'Fixed Price',
    clientInformation: { name: 'Priya Subramanian', company: 'Apex Retail Group', location: 'Chennai, India', projectsPosted: 7 },
    requirements: [
      'Clean and transform raw sales spreadsheets into a star schema.',
      'Interactive slicers for region, sales rep, and product category.',
      'Executive summary view exportable as PDF.',
    ],
    deliverables: [
      'Power BI (.pbix) dashboard file',
      'Data refresh instructions for monthly updates',
    ],
    timeline: [
      { title: 'Data Cleaning & Model', due: 'Day 4', description: 'Validate metrics and KPI formulas.' },
      { title: 'Dashboard Build & Polish', due: 'Day 10', description: 'Finalize visuals and walkthrough.' },
    ],
    structuredBrief: null,
    status: 'OPEN',
  },
  {
    seedKey: 'seed-ai-prompt-assistant',
    title: 'AI Support Assistant Prompt Engineering & Eval',
    description:
      'Design, test, and refine system prompts and evaluation rubrics for a customer support chatbot powered by LLMs to improve answer accuracy and reduce hallucinations.',
    category: 'AI & Machine Learning',
    requiredSkills: ['Generative AI', 'Prompt Engineering', 'Python', 'Data Analysis'],
    budget: { min: 45, max: 75, currency: 'USD' },
    duration: '2–3 weeks',
    experienceLevel: 'Advanced',
    projectType: 'Hourly',
    clientInformation: { name: 'Marcus Chen', company: 'HelpDesk AI', location: 'San Francisco, USA', projectsPosted: 4 },
    requirements: [
      'Audit existing support prompt templates and failure cases.',
      'Build a 50-question evaluation dataset.',
      'Document recommended guardrails and fallback responses.',
    ],
    deliverables: [
      'Versioned prompt library',
      'Evaluation report comparing baseline vs refined prompts',
    ],
    timeline: [
      { title: 'Failure Analysis', due: 'Week 1', description: 'Review current logs and edge cases.' },
      { title: 'Prompt Iteration & Eval', due: 'Week 2–3', description: 'Deliver refined prompts and metrics.' },
    ],
    structuredBrief: null,
    status: 'OPEN',
  },
  {
    seedKey: 'seed-business-consulting-pitch',
    title: 'Startup Market Research & Investor Pitch Deck',
    description:
      'Conduct competitor analysis and create a concise 14-slide investor pitch deck for a seed-stage fintech startup preparing for fundraising.',
    category: 'Business & Consulting',
    requiredSkills: ['Market Research', 'Business Consulting', 'Presentation Design', 'Financial Analysis'],
    budget: { min: 800, max: 1500, currency: 'USD' },
    duration: '1–2 weeks',
    experienceLevel: 'Expert',
    projectType: 'Fixed Price',
    clientInformation: { name: 'Sofia Alvarez', company: 'PayBridge Ventures', location: 'Madrid, Spain', projectsPosted: 2 },
    requirements: [
      'TAM/SAM/SOM market sizing with cited sources.',
      'Competitive landscape matrix.',
      'Clean, editable slide deck (PowerPoint / Google Slides / Figma).',
    ],
    deliverables: [
      '14-slide editable investor deck',
      'Research summary & source sheet',
    ],
    timeline: [
      { title: 'Research & Storyline', due: 'Day 5', description: 'Outline slide narrative and data.' },
      { title: 'Designed Deck', due: 'Day 12', description: 'Deliver final polished slides.' },
    ],
    structuredBrief: null,
    status: 'OPEN',
  },
  {
    seedKey: 'seed-uiux-figma-prototype',
    title: 'E-Commerce Checkout UX Redesign in Figma',
    description:
      'Redesign a multi-step web checkout flow to reduce cart abandonment. Deliver wireframes, high-fidelity Figma screens, and an interactive prototype.',
    category: 'UI/UX & Product Design',
    requiredSkills: ['UI/UX Design', 'Figma', 'Product Management'],
    budget: { min: 950, max: 1600, currency: 'USD' },
    duration: '2–3 weeks',
    experienceLevel: 'Intermediate',
    projectType: 'Fixed Price',
    clientInformation: { name: 'Hannah Kim', company: 'LoomCart', location: 'Seoul, South Korea', projectsPosted: 5 },
    requirements: [
      'UX review of current checkout friction points.',
      'Desktop and mobile high-fidelity screens.',
      'Developer-ready component specs in Figma.',
    ],
    deliverables: [
      'Figma design system & component library',
      'Clickable desktop & mobile checkout prototype',
    ],
    timeline: [
      { title: 'UX Audit & Wireframes', due: 'Week 1', description: 'Identify key drop-off issues.' },
      { title: 'High-Fidelity Prototype', due: 'Week 2–3', description: 'Deliver interactive Figma file.' },
    ],
    structuredBrief: null,
    status: 'OPEN',
  },
  {
    seedKey: 'seed-social-media-management',
    title: 'Instagram Growth & Content Calendar Management',
    description:
      'Plan and schedule a 30-day Instagram content calendar for a specialty coffee brand, including captions, hashtag research, and basic reel ideas.',
    category: 'Social Media Management',
    requiredSkills: ['Social Media Marketing', 'Instagram Marketing', 'Canva', 'Content Writing'],
    budget: { min: 300, max: 550, currency: 'USD' },
    duration: '1–2 weeks',
    experienceLevel: 'Beginner',
    projectType: 'Fixed Price',
    clientInformation: { name: 'Rohan Deshmukh', company: 'RoastCraft Coffee', location: 'Pune, India', projectsPosted: 1 },
    requirements: [
      '30-day content calendar (12 posts + 8 reels + stories).',
      'Captions with clear calls to action and relevant hashtags.',
      'Brand-consistent visual templates.',
    ],
    deliverables: [
      '30-day content calendar spreadsheet',
      'Canva design templates',
    ],
    timeline: [
      { title: 'Content Strategy', due: 'Day 4', description: 'Define content pillars.' },
      { title: 'Calendar & Templates', due: 'Day 12', description: 'Deliver ready-to-post pack.' },
    ],
    structuredBrief: null,
    status: 'OPEN',
  },
];

async function runSeed() {
  const connected = await connectDB(env.mongoUri);
  if (!connected) {
    console.error('[seed] Could not connect to MongoDB. Aborting seed.');
    process.exit(1);
  }

  let upsertedCount = 0;
  let updatedCount = 0;

  for (const proj of SEED_PROJECTS) {
    const result = await Project.updateOne(
      { seedKey: proj.seedKey },
      {
        $set: {
          ...proj,
          isSeeded: true,
        },
      },
      { upsert: true }
    );

    if (result.upsertedCount > 0) {
      upsertedCount += 1;
    } else if (result.matchedCount > 0) {
      updatedCount += 1;
    }
  }

  console.log(
    `[seed] Seed complete. Inserted: ${upsertedCount}, Updated: ${updatedCount}, Total seed definitions: ${SEED_PROJECTS.length}.`
  );

  await disconnectDB();
  process.exit(0);
}

runSeed().catch(async (err) => {
  console.error('[seed] Error:', err.message);
  await disconnectDB();
  process.exit(1);
});
