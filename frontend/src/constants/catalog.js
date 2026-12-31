export const INDUSTRIES = [
  'Food & Hospitality',
  'SaaS & Technology',
  'E-Commerce & Retail',
  'Healthcare & Wellness',
  'Education & EdTech',
  'Finance & FinTech',
  'Real Estate',
  'Media & Entertainment',
  'Agency & Consulting',
  'Other',
];

export const INDUSTRY_SPECIALTY_FIELDS = {
  'Food & Hospitality': [
    'Restaurant Websites',
    'Online Ordering & Delivery',
    'Menu & QR Design',
    'Table Reservation Systems',
    'Food Photography & Video',
    'Local SEO & Reviews',
    'POS & Billing Integrations',
    'Brand Identity',
  ],
  'SaaS & Technology': [
    'Full-Stack Web Apps',
    'Cloud & DevOps',
    'API & Microservices',
    'UI/UX Design Systems',
    'AI & Automation',
    'Security & Audits',
    'Mobile Apps',
    'Technical Writing',
  ],
  'E-Commerce & Retail': [
    'Shopify & WooCommerce',
    'Payment & Checkout Setup',
    'Inventory Management',
    'Product Photography',
    'Conversion Optimization',
    'Mobile Shopping Apps',
    'Email & Retention Marketing',
    'SEO & Paid Ads',
  ],
  'Healthcare & Wellness': [
    'Patient Portals & Booking',
    'Telehealth Apps',
    'Clinic Websites',
    'Wellness & Fitness Apps',
    'Medical Content Writing',
    'Compliance & Security',
    'Brand & Visual Identity',
    'Analytics Dashboards',
  ],
  'Education & EdTech': [
    'LMS Platforms',
    'Interactive Course Apps',
    'Student Dashboards',
    'Video Production & Editing',
    'Curriculum & Content Design',
    'Quiz & Assessment Tools',
    'Mobile Learning Apps',
    'SEO & Growth',
  ],
  'Finance & FinTech': [
    'Payment Gateway Integration',
    'Financial Dashboards',
    'KYC & Compliance Flows',
    'Mobile Banking UI',
    'Security & Audits',
    'Data & Analytics Pipelines',
    'AI Fraud Detection',
    'Fintech Copywriting',
  ],
  'Real Estate': [
    'Property Listing Portals',
    '3D Virtual Tours & Video',
    'Lead Capture & CRM',
    'Interactive Maps & Search',
    'Broker & Agent Websites',
    'Floor Plan & Visual Design',
    'Local SEO & Ads',
    'Booking & Visit Scheduling',
  ],
  'Media & Entertainment': [
    'Video Editing & Motion',
    'Streaming Platforms',
    'Podcast & Audio Production',
    'Creator Websites',
    'Social Media Graphics',
    'Thumbnail & Brand Design',
    'Event Ticketing Apps',
    'Content Strategy',
  ],
  'Agency & Consulting': [
    'Client Portals',
    'Pitch Decks & Branding',
    'Marketing Websites',
    'CRM & Workflow Automation',
    'Case Study Copywriting',
    'UI/UX Prototyping',
    'Analytics & Reporting',
    'Lead Generation Funnels',
  ],
  Other: [
    'Web Development',
    'UI/UX Design',
    'Mobile Apps',
    'E-Commerce',
    'AI & Automation',
    'Copywriting & SEO',
    'Video & Motion',
    'Branding & Graphics',
  ],
};

export const CATEGORY_CATALOG = {
  'Web Development': {
    subcategories: ['Marketing Sites', 'Full-Stack Web Apps', 'Dashboards', 'APIs & Backends'],
    skills: ['React', 'Node.js', 'MongoDB', 'Express', 'JavaScript', 'CSS', 'REST APIs', 'Performance'],
  },
  'UI/UX Design': {
    subcategories: ['Web UI', 'Mobile App UI', 'Design Systems', 'UX Audits'],
    skills: ['Figma', 'Wireframes', 'Prototyping', 'UX Audits', 'Landing Pages', 'Mobile UI'],
  },
  'Mobile Apps': {
    subcategories: ['iOS & Android', 'Cross-Platform', 'MVP Prototype', 'App Maintenance'],
    skills: ['React Native', 'iOS', 'Android', 'Push Alerts'],
  },
  'E-Commerce': {
    subcategories: ['Shopify Stores', 'Custom Storefront', 'Checkout Optimization', 'Catalog Setup'],
    skills: ['Shopify', 'WooCommerce', 'Stripe', 'Checkout UX', 'SEO', 'Catalogs'],
  },
  'AI & Automation': {
    subcategories: ['AI Chatbots', 'Workflow Automation', 'Document Parsing', 'LLM Integrations'],
    skills: ['Gemini API', 'Node.js', 'Webhooks', 'Chatbots'],
  },
  'Copywriting & SEO': {
    subcategories: ['Landing Page Copy', 'Technical SEO', 'Email Sequences', 'Blog Content'],
    skills: ['Landing Copy', 'SEO', 'Email Sequences', 'Blogs'],
  },
  'Video & Motion': {
    subcategories: ['Product Demos', 'Short-Form Reels', 'Motion Graphics', 'Ad Cuts'],
    skills: ['After Effects', 'Reels', 'Product Demos', 'Captions'],
  },
  'Branding & Graphics': {
    subcategories: ['Brand Identity', 'Logos', 'Packaging', 'Social Kits'],
    skills: ['Logos', 'Typography', 'Color Systems', 'Packaging', 'Canva', 'Illustrator', 'Social Kits'],
  },
};

export const REPORT_REASONS = [
  'Missed deadlines without communication',
  'Plagiarized or misrepresented portfolio work',
  'Unprofessional behavior or harassment',
  'Requested off-platform payment fraud',
  'Other violation',
];

export const CURRENCIES = [
  { code: 'USD', symbol: '$', label: 'USD ($) — US Dollar', rateFromUsd: 1 },
  { code: 'INR', symbol: '₹', label: 'INR (₹) — Indian Rupee', rateFromUsd: 84 },
  { code: 'EUR', symbol: '€', label: 'EUR (€) — Euro', rateFromUsd: 0.92 },
  { code: 'GBP', symbol: '£', label: 'GBP (£) — British Pound', rateFromUsd: 0.79 },
  { code: 'AUD', symbol: 'A$', label: 'AUD (A$) — Australian Dollar', rateFromUsd: 1.52 },
  { code: 'CAD', symbol: 'C$', label: 'CAD (C$) — Canadian Dollar', rateFromUsd: 1.38 },
  { code: 'SGD', symbol: 'S$', label: 'SGD (S$) — Singapore Dollar', rateFromUsd: 1.34 },
  { code: 'AED', symbol: 'AED ', label: 'AED — UAE Dirham', rateFromUsd: 3.67 },
  { code: 'JPY', symbol: '¥', label: 'JPY (¥) — Japanese Yen', rateFromUsd: 152 },
  { code: 'CHF', symbol: 'CHF ', label: 'CHF — Swiss Franc', rateFromUsd: 0.88 },
  { code: 'CNY', symbol: '¥', label: 'CNY (¥) — Chinese Yuan', rateFromUsd: 7.2 },
  { code: 'NZD', symbol: 'NZ$', label: 'NZD (NZ$) — New Zealand Dollar', rateFromUsd: 1.66 },
  { code: 'BRL', symbol: 'R$', label: 'BRL (R$) — Brazilian Real', rateFromUsd: 5.7 },
  { code: 'MXN', symbol: 'MX$', label: 'MXN (MX$) — Mexican Peso', rateFromUsd: 19.8 },
  { code: 'ZAR', symbol: 'R', label: 'ZAR (R) — South African Rand', rateFromUsd: 17.6 },
  { code: 'SEK', symbol: 'kr ', label: 'SEK — Swedish Krona', rateFromUsd: 10.6 },
  { code: 'NOK', symbol: 'kr ', label: 'NOK — Norwegian Krone', rateFromUsd: 10.9 },
  { code: 'KRW', symbol: '₩', label: 'KRW (₩) — South Korean Won', rateFromUsd: 1380 },
];

let activeDefaultCurrency = '';

export function setDefaultCurrency(code = '') {
  const cleaned = String(code || '').trim().toUpperCase();
  const valid = CURRENCIES.some((c) => c.code === cleaned);
  activeDefaultCurrency = valid ? cleaned : '';
}

export function getDefaultCurrency() {
  return activeDefaultCurrency;
}

export function convertCurrency(amount, fromCode = 'USD', toCode = 'USD') {
  const num = Number(amount || 0);
  if (!num || fromCode === toCode) return Math.round(num);
  const from = CURRENCIES.find((c) => c.code === fromCode);
  const to = CURRENCIES.find((c) => c.code === toCode);
  if (!from || !to) return Math.round(num);
  const inUsd = num / from.rateFromUsd;
  return Math.round(inUsd * to.rateFromUsd);
}

export function getCurrencySymbol(currencyCode = 'USD') {
  const code = activeDefaultCurrency || currencyCode || 'USD';
  const found = CURRENCIES.find((c) => c.code === code);
  return found ? found.symbol : `${code} `;
}

export function formatMoney(amount, currencyCode = 'USD') {
  const targetCode = activeDefaultCurrency || currencyCode || 'USD';
  const sourceCode = currencyCode || 'USD';
  const displayAmount = activeDefaultCurrency
    ? convertCurrency(amount, sourceCode, targetCode)
    : Number(amount || 0);
  const found = CURRENCIES.find((c) => c.code === targetCode);
  const symbol = found ? found.symbol : `${targetCode} `;
  return `${symbol}${displayAmount.toLocaleString()}`;
}

export function convertUsdAmount(usdAmount, currencyCode = 'USD') {
  const code = activeDefaultCurrency || currencyCode || 'USD';
  const found = CURRENCIES.find((c) => c.code === code);
  const rate = found ? found.rateFromUsd : 1;
  return Math.round(Number(usdAmount || 0) * rate);
}

export function formatRateFromUsd(usdHourly, currencyCode = 'USD') {
  const targetCode = activeDefaultCurrency || currencyCode || 'USD';
  return `${formatMoney(convertUsdAmount(usdHourly, targetCode), targetCode)}/hr`;
}

export const POPULAR_LOCATIONS = [
  'Vijayawada, India',
  'Hyderabad, India',
  'Visakhapatnam, India',
  'Bengaluru, India',
  'Chennai, India',
  'Mumbai, India',
  'Pune, India',
  'Delhi, India',
  'Kolkata, India',
  'Ahmedabad, India',
  'Kochi, India',
  'Jaipur, India',
  'Remote',
  'London, UK',
  'New York, US',
  'San Francisco, US',
  'Austin, US',
  'Toronto, CA',
  'Dublin, IE',
  'Berlin, DE',
  'Amsterdam, NL',
  'Madrid, ES',
  'Dubai, UAE',
  'Singapore',
  'Tokyo, JP',
  'Sydney, AU',
  'Cairo, EG',
];
