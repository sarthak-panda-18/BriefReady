export const ALL_SLOTS = [
  'pages',
  'features',
  'content',
  'design',
  'deadline',
  'budget',
  'responsibilities',
  'done',
  'other',
];

export const REQUIRED_SLOTS = [
  'pages',
  'features',
  'content',
  'design',
  'deadline',
  'budget',
  'responsibilities',
  'done',
];

export const SLOT_META = {
  pages: {
    label: 'Pages & Structure',
    question: 'Which pages or sections do you need on the site?',
    priority: 'high',
  },
  features: {
    label: 'Features & Functionality',
    question: 'What specific features or actions should users be able to do?',
    priority: 'high',
  },
  content: {
    label: 'Content & Assets',
    question: 'Will you provide the text, images, logo, and other assets?',
    priority: 'medium',
  },
  design: {
    label: 'Design & Style',
    question: 'Do you have a brand style, colors, or example sites you like?',
    priority: 'medium',
  },
  deadline: {
    label: 'Deadline & Timeline',
    question: 'When do you need the project completed or launched?',
    priority: 'high',
  },
  budget: {
    label: 'Budget',
    question: 'What is your target budget or budget range for this project?',
    priority: 'high',
  },
  responsibilities: {
    label: 'Responsibilities',
    question: 'Who will handle hosting, domain setup, and ongoing maintenance?',
    priority: 'medium',
  },
  done: {
    label: 'Definition of Done',
    question: 'How will we know the project is complete and ready to sign off?',
    priority: 'medium',
  },
  other: {
    label: 'Other Details',
    question: 'Could you clarify this detail?',
    priority: 'low',
  },
};

export const STATUSES = ['confirmed', 'unclear', 'missing'];
export const SOURCES = ['request', 'reply', 'user'];
export const PRIORITIES = ['high', 'medium', 'low'];
