/**
 * Temporary mock data for Phase 2 UI foundation.
 *
 * No backend API calls or database persistence are used here.
 * Replace these exports with real API calls via src/services/ in future phases.
 */

export const FREELANCER_PROFILE_PREVIEW = {
  name: 'Freelancer',
  role: 'Full-Stack Developer',
  initials: 'FL',
};

export const DASHBOARD_STATS = [
  {
    id: 'active-projects',
    label: 'Active Projects',
    value: '4',
    helper: '2 due this month',
    icon: 'briefcase',
    tone: 'indigo',
  },
  {
    id: 'pending-proposals',
    label: 'Pending Proposals',
    value: '6',
    helper: 'Awaiting client review',
    icon: 'fileText',
    tone: 'amber',
  },
  {
    id: 'completed-projects',
    label: 'Completed Projects',
    value: '18',
    helper: 'All deliverables approved',
    icon: 'checkCircle',
    tone: 'emerald',
  },
  {
    id: 'upcoming-deadlines',
    label: 'Upcoming Deadlines',
    value: '3',
    helper: 'Next due in 3 days',
    icon: 'clock',
    tone: 'rose',
  },
];

export const RECOMMENDED_PROJECTS = [
  {
    id: 'rec-1',
    title: 'SaaS Analytics Dashboard Redesign',
    description:
      'Redesign an existing customer analytics portal with clearer KPI views, responsive tables, and improved filtering.',
    skills: ['React', 'Tailwind CSS', 'Data Visualization'],
    budgetRange: '$1,800 – $2,600',
    duration: '3–4 weeks',
  },
  {
    id: 'rec-2',
    title: 'Client Onboarding Workflow API',
    description:
      'Build REST endpoints to capture structured project requirements, validation rules, and checklist generation.',
    skills: ['Node.js', 'Express', 'MongoDB'],
    budgetRange: '$1,200 – $1,900',
    duration: '2–3 weeks',
  },
  {
    id: 'rec-3',
    title: 'E-Commerce Storefront Performance Pass',
    description:
      'Audit and optimize core web vitals, image loading, and checkout flow responsiveness for a retail web app.',
    skills: ['React', 'Vite', 'Performance'],
    budgetRange: '$900 – $1,400',
    duration: '1–2 weeks',
  },
];

export const ACTIVE_PROJECTS = [
  {
    id: 'act-1',
    title: 'Inventory Tracking Web App',
    client: 'Northwind Logistics',
    progress: 72,
    deadline: 'Jan 12, 2027',
    status: 'In Progress',
  },
  {
    id: 'act-2',
    title: 'Booking & Scheduling Portal',
    client: 'Crestview Studio',
    progress: 45,
    deadline: 'Jan 24, 2027',
    status: 'In Review',
  },
  {
    id: 'act-3',
    title: 'Marketing Landing System',
    client: 'Looma Health',
    progress: 88,
    deadline: 'Jan 06, 2027',
    status: 'Near Completion',
  },
];

export const UPCOMING_DEADLINES = [
  {
    id: 'dl-1',
    project: 'Marketing Landing System',
    date: 'Jan 06, 2027',
    daysLeft: '8 days left',
    status: 'On Track',
  },
  {
    id: 'dl-2',
    project: 'Inventory Tracking Web App',
    date: 'Jan 12, 2027',
    daysLeft: '14 days left',
    status: 'Due Soon',
  },
  {
    id: 'dl-3',
    project: 'Booking & Scheduling Portal',
    date: 'Jan 24, 2027',
    daysLeft: '26 days left',
    status: 'On Track',
  },
];

export const RECENT_ACTIVITY = [
  {
    id: 'ev-1',
    title: 'New project invitation received',
    detail: 'Invited to review brief for "B2B Support Portal".',
    time: '2 hours ago',
    type: 'invitation',
  },
  {
    id: 'ev-2',
    title: 'Proposal submitted',
    detail: 'Sent estimate for "SaaS Analytics Dashboard Redesign".',
    time: 'Yesterday',
    type: 'proposal',
  },
  {
    id: 'ev-3',
    title: 'Task marked completed',
    detail: 'Finished "Responsive header & navigation" milestone.',
    time: '2 days ago',
    type: 'task',
  },
  {
    id: 'ev-4',
    title: 'Client provided feedback',
    detail: 'Crestview Studio approved the scheduling wireframe.',
    time: '3 days ago',
    type: 'feedback',
  },
];
