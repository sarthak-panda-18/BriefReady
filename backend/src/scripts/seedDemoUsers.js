import dotenv from 'dotenv';
import bcrypt from 'bcrypt';
import dns from 'node:dns';
import mongoose from 'mongoose';
import path from 'path';
import { fileURLToPath } from 'url';

// Match backend/src/config/db.js Windows Atlas SRV lookup workaround
const dnsServers = dns.getServers();
if (
  dnsServers.length === 0 ||
  dnsServers.every((s) => s === '127.0.0.1' || s === '::1')
) {
  dns.setServers(['1.1.1.1', '8.8.8.8']);
}

import { User } from '../models/User.js';
import { Freelancer } from '../models/Freelancer.js';
import { ClientProject } from '../models/ClientProject.js';
import { WorkRequest } from '../models/WorkRequest.js';
import { Activity } from '../models/Activity.js';
import FreelancerProfile from '../freelancer/models/Freelancer.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const MONGO_URI = process.env.MONGODB_URI || process.env.MONGO_URI;
if (!MONGO_URI) {
  console.error('Missing MONGODB_URI in backend/.env');
  process.exit(1);
}

const CLIENT_PASSWORD = 'client123';
const FREELANCER_PASSWORD = 'free123';

const CLIENT_PROFILES = [
  { name: 'Aarav Mehta', company: 'Burger Haven Co.', industry: 'Food & Hospitality', location: 'Bengaluru, India', fields: ['Web Development', 'UI/UX Design'] },
  { name: 'Maya Kapoor', company: 'FinPulse Labs', industry: 'Finance & FinTech', location: 'Mumbai, India', fields: ['Web Development', 'AI & Automation'] },
  { name: 'Rohan Nair', company: 'Nordic Roasters', industry: 'E-Commerce & Retail', location: 'Kochi, India', fields: ['E-Commerce', 'Branding & Graphics'] },
  { name: 'Sneha Reddy', company: 'Apex Health', industry: 'Healthcare & Wellness', location: 'Hyderabad, India', fields: ['Mobile Apps', 'UI/UX Design'] },
  { name: 'Vikram Joshi', company: 'EduSpark Learning', industry: 'Education & EdTech', location: 'Pune, India', fields: ['Web Development', 'Copywriting & SEO'] },
  { name: 'Priya Sharma', company: 'Verde Organics', industry: 'E-Commerce & Retail', location: 'Delhi, India', fields: ['E-Commerce', 'Video & Motion'] },
  { name: 'Kabir Verma', company: 'CloudMesh SaaS', industry: 'SaaS & Technology', location: 'Chennai, India', fields: ['AI & Automation', 'Web Development'] },
  { name: 'Ananya Rao', company: 'UrbanNest Realty', industry: 'Real Estate', location: 'Vijayawada, India', fields: ['Web Development', 'Branding & Graphics'] },
  { name: 'Dev Malhotra', company: 'PulseFit Studio', industry: 'Healthcare & Wellness', location: 'Remote', fields: ['Mobile Apps', 'Video & Motion'] },
  { name: 'Nisha Kulkarni', company: 'CraftMedia Agency', industry: 'Agency & Consulting', location: 'London, UK', fields: ['UI/UX Design', 'Copywriting & SEO'] },
];

const FREELANCER_PROFILES = [
  { name: 'Arjun Rao', field: 'Web Development', skills: ['React', 'Node.js', 'MongoDB', 'Express', 'REST APIs'], rate: 55, rating: 4.9, completed: 14, location: 'Hyderabad, India', color: '#006948', headline: 'Full-stack MERN developer shipping verified scopes on time' },
  { name: 'Isha Menon', field: 'UI/UX Design', skills: ['Figma', 'Wireframes', 'Prototyping', 'Design Systems', 'UX Audits'], rate: 48, rating: 4.8, completed: 11, location: 'Bengaluru, India', color: '#0f766e', headline: 'Product designer specializing in crisp SaaS dashboards' },
  { name: 'Karthik Iyer', field: 'Mobile Apps', skills: ['React Native', 'iOS', 'Android', 'Push Alerts'], rate: 60, rating: 4.7, completed: 8, location: 'Chennai, India', color: '#1e3a8a', headline: 'Cross-platform mobile engineer for MVPs & consumer apps' },
  { name: 'Meera Das', field: 'E-Commerce', skills: ['Shopify', 'WooCommerce', 'Stripe', 'Checkout UX', 'SEO'], rate: 52, rating: 4.9, completed: 16, location: 'Mumbai, India', color: '#047857', headline: 'Conversion-focused Shopify & Stripe storefront specialist' },
  { name: 'Siddharth Bose', field: 'AI & Automation', skills: ['Gemini API', 'Node.js', 'Webhooks', 'Chatbots'], rate: 75, rating: 4.8, completed: 6, location: 'Remote', color: '#1f2937', headline: 'LLM integration engineer building reliable AI workflows' },
  { name: 'Tanya Sen', field: 'Copywriting & SEO', skills: ['Landing Copy', 'SEO', 'Email Sequences', 'Blogs'], rate: 38, rating: 4.6, completed: 9, location: 'Kolkata, India', color: '#9a3412', headline: 'SaaS & e-commerce copywriter focused on clarity and search' },
  { name: 'Rahul Gill', field: 'Video & Motion', skills: ['After Effects', 'Reels', 'Product Demos', 'Captions'], rate: 45, rating: 4.7, completed: 2, location: 'Pune, India', color: '#7c2d12', headline: 'Rising motion designer crafting crisp product demo cuts' },
  { name: 'Diya Patel', field: 'Branding & Graphics', skills: ['Logos', 'Typography', 'Color Systems', 'Packaging', 'Illustrator'], rate: 42, rating: 4.9, completed: 12, location: 'Ahmedabad, India', color: '#14532d', headline: 'Brand identity designer for modern D2C & tech startups' },
  { name: 'Nikhil Varma', field: 'Web Development', skills: ['React', 'JavaScript', 'CSS', 'Performance', 'MongoDB'], rate: 40, rating: 4.5, completed: 2, location: 'Visakhapatnam, India', color: '#0f172a', headline: 'Frontend specialist & rising newcomer on BriefReady' },
  { name: 'Sana Khan', field: 'UI/UX Design', skills: ['Figma', 'Landing Pages', 'Mobile UI', 'Prototyping'], rate: 50, rating: 4.8, completed: 7, location: 'London, UK', color: '#065f46', headline: 'Clean editorial UI designer for web and mobile launches' },
];

const PROJECT_TEMPLATES = [
  { title: 'Burger Haven Ordering Site', budget: 2400, currency: 'USD', status: 'in_progress', deadline: '2027-02-15', text: 'Need a modern burger restaurant site with menu, cart, and Stripe online ordering.' },
  { title: 'FinPulse SaaS Onboarding Flow', budget: 1650, currency: 'USD', status: 'negotiating', deadline: '2027-01-28', text: 'Redesign our 4-step KYC onboarding flow in Figma with interactive prototypes.' },
  { title: 'Nordic Roasters Shopify Store', budget: 2900, currency: 'USD', status: 'completed', deadline: '2026-12-20', text: 'Migrate coffee subscription catalog to Shopify with recurring checkout.' },
  { title: 'Apex Health Mobile Booking App', budget: 4200, currency: 'USD', status: 'in_progress', deadline: '2027-03-10', text: 'React Native patient appointment booking app with push notifications.' },
  { title: 'EduSpark Course Checkout Portal', budget: 185000, currency: 'INR', status: 'approved', deadline: '2027-02-22', text: 'Course landing page + Razorpay/Stripe checkout portal for 12 cohorts.' },
  { title: 'Verde Organics Launch Film', budget: 1200, currency: 'USD', status: 'completed', deadline: '2026-12-12', text: '60-second product launch video plus 3 vertical reels with captions.' },
  { title: 'CloudMesh AI Support Triage Bot', budget: 3600, currency: 'USD', status: 'in_progress', deadline: '2027-02-28', text: 'LLM chatbot triaging tickets from Zendesk webhooks with human escalation.' },
  { title: 'UrbanNest Brand Identity Kit', budget: 1400, currency: 'USD', status: 'approved', deadline: '2027-02-05', text: 'Logo system, color palette, typography, and listing brochure templates.' },
  { title: 'PulseFit Member Workout App', budget: 3800, currency: 'USD', status: 'negotiating', deadline: '2027-03-20', text: 'Cross-platform studio workout tracker with class reminders.' },
  { title: 'CraftMedia SEO & Landing Copy', budget: 950, currency: 'GBP', status: 'completed', deadline: '2026-12-18', text: 'Rewrite homepage, pricing page, and 4 technical SEO pillar articles.' },
];

async function run() {
  console.log('Connecting to MongoDB...');
  await mongoose.connect(MONGO_URI);
  console.log('Connected.');

  const clientHash = await bcrypt.hash(CLIENT_PASSWORD, 10);
  const freelancerHash = await bcrypt.hash(FREELANCER_PASSWORD, 10);

  const clientUsers = [];
  for (let i = 0; i < 10; i++) {
    const profile = CLIENT_PROFILES[i];
    const email = `client${i + 1}@gmail.com`;
    const user = await User.findOneAndUpdate(
      { email },
      {
        $set: {
          name: profile.name,
          email,
          passwordHash: clientHash,
          role: 'client',
          accountType: 'company',
          companyName: profile.company,
          industry: profile.industry,
          location: profile.location,
          bio: `${profile.company} — hiring verified talent on BriefReady.`,
          preferredFields: profile.fields,
          strikes: 0,
          banned: false,
        },
      },
      { upsert: true, returnDocument: 'after' }
    );
    clientUsers.push(user);
  }
  console.log(`Seeded ${clientUsers.length} client users (client1@gmail.com .. client10@gmail.com).`);

  const freelancerUsers = [];
  const freelancerDocs = [];
  for (let i = 0; i < 10; i++) {
    const p = FREELANCER_PROFILES[i];
    const email = `free${i + 1}@gmail.com`;
    const user = await User.findOneAndUpdate(
      { email },
      {
        $set: {
          name: p.name,
          email,
          passwordHash: freelancerHash,
          role: 'freelancer',
          accountType: 'individual',
          location: p.location,
          bio: p.headline,
          preferredFields: [p.field],
          strikes: 0,
          banned: false,
        },
      },
      { upsert: true, returnDocument: 'after' }
    );
    freelancerUsers.push(user);

    const initials = p.name
      .split(' ')
      .map((s) => s[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();

    const dirDoc = await Freelancer.findOneAndUpdate(
      { userId: user._id },
      {
        $set: {
          userId: user._id,
          name: p.name,
          headline: p.headline,
          field: p.field,
          fields: [p.field],
          skills: p.skills,
          rating: p.rating,
          completedWorks: p.completed,
          hourlyRate: p.rate,
          location: p.location,
          availability: i % 3 === 0 ? 'Available now' : 'Available this week',
          avatarInitials: initials,
          accentColor: p.color,
          portfolioUrl: `https://briefready.demo/${user.email.split('@')[0]}`,
          pastWork: [
            {
              title: `${p.field} Case Study`,
              summary: `Delivered a scoped ${p.field.toLowerCase()} engagement with verified milestones.`,
              year: 2026,
              role: 'Lead Contributor',
              impact: 'Delivered on time & budget',
              tags: p.skills.slice(0, 3),
            },
          ],
        },
      },
      { upsert: true, returnDocument: 'after' }
    );
    freelancerDocs.push(dirDoc);

    await FreelancerProfile.findOneAndUpdate(
      { userId: user._id },
      {
        $set: {
          userId: user._id,
          devProfileKey: `seed-${email}`,
          personalInfo: {
            fullName: p.name,
            email,
            location: p.location,
          },
          professionalDetails: {
            headline: p.headline,
            about: `${p.headline}. Experienced in ${p.skills.join(', ')}.`,
            experienceLevel: p.completed >= 10 ? 'Expert' : p.completed >= 5 ? 'Intermediate' : 'Beginner',
            yearsOfExperience: p.completed >= 10 ? 5 : 2,
          },
          skills: p.skills,
          interests: [p.field],
          availability: {
            status: 'Available',
            workPreference: 'Remote',
            hourlyRate: p.rate,
          },
        },
      },
      { upsert: true, returnDocument: 'after' }
    );
  }
  console.log(`Seeded ${freelancerUsers.length} freelancer users + directory & hub profiles (free1@gmail.com .. free10@gmail.com).`);

  // Clear previously seeded transactions for these exact 10 clients so re-running stays clean & idempotent
  const clientIds = clientUsers.map((u) => u._id);
  await ClientProject.deleteMany({ ownerId: { $in: clientIds } });
  await WorkRequest.deleteMany({ ownerId: { $in: clientIds } });
  await Activity.deleteMany({ ownerId: { $in: clientIds } });

  const projectDocs = [];
  for (let i = 0; i < 10; i++) {
    const client = clientUsers[i];
    const primaryFreelancer = freelancerDocs[i];
    const backupFreelancer = freelancerDocs[(i + 1) % 10];
    const tpl = PROJECT_TEMPLATES[i];

    const isCompleted = tpl.status === 'completed';
    const isActive = tpl.status === 'in_progress' || isCompleted;

    const proj = await ClientProject.create({
      ownerId: client._id,
      title: tpl.title,
      originalText: tpl.text,
      categories: [primaryFreelancer.field],
      skills: primaryFreelancer.skills.slice(0, 4),
      brief: {
        summary: tpl.text,
        goals: `Deliver ${tpl.title} cleanly with verified milestone sign-off.`,
        constraints: `Target launch ${tpl.deadline}. Budget locked at ${tpl.budget} ${tpl.currency}.`,
        openQuestions: isActive ? [] : ['Confirm final brand assets and staging access.'],
      },
      deliverables: [
        { title: 'Discovery & Architecture', status: 'done', dueDate: tpl.deadline },
        { title: 'Core Implementation', status: isCompleted ? 'done' : isActive ? 'in_progress' : 'todo', dueDate: tpl.deadline },
        { title: 'QA & Launch Handover', status: isCompleted ? 'done' : 'todo', dueDate: tpl.deadline },
      ],
      budget: tpl.budget,
      currency: tpl.currency,
      deadline: tpl.deadline,
      status: tpl.status,
      activeVersion: 1,
      scopeVersions: [
        {
          version: 1,
          summary: tpl.text,
          deliverables: ['Discovery & Architecture', 'Core Implementation', 'QA & Launch Handover'],
          budget: tpl.budget,
          deadline: tpl.deadline,
          note: 'Initial approved brief (v1)',
        },
      ],
      assignedFreelancerId: primaryFreelancer._id,
      proposals: [
        {
          freelancerId: primaryFreelancer._id,
          freelancerName: primaryFreelancer.name,
          proposedBudget: tpl.budget,
          proposedDeadline: tpl.deadline,
          pitch: `Happy to take on ${tpl.title} within your approved scope and deadline.`,
          status: isActive ? 'accepted' : 'pending',
        },
        {
          freelancerId: backupFreelancer._id,
          freelancerName: backupFreelancer.name,
          proposedBudget: Math.round(tpl.budget * 1.12),
          proposedDeadline: tpl.deadline,
          pitch: `I can deliver this with extra QA coverage and post-launch support.`,
          status: isActive ? 'rejected' : 'pending',
        },
      ],
      agreement: {
        approved: isActive,
        approvedAt: isActive ? new Date() : null,
        agreedBudget: isActive ? tpl.budget : null,
        agreedDeadline: isActive ? tpl.deadline : '',
        note: isActive ? 'Dual-approved Scope v1 agreement' : '',
      },
      negotiationHistory: [
        { sender: 'client', text: `Hi ${primaryFreelancer.name}, sharing Scope v1 for ${tpl.title}.`, offerAmount: tpl.budget },
        { sender: 'freelancer', text: `Reviewed the brief clearly — looks great, ready to kick off!`, offerAmount: tpl.budget },
      ],
      review: isCompleted
        ? {
            rating: 5,
            comment: `${primaryFreelancer.name} delivered ${tpl.title} right on schedule with crisp communication.`,
            createdAt: new Date(),
          }
        : undefined,
    });
    projectDocs.push(proj);

    await Activity.create([
      {
        ownerId: client._id,
        type: 'project_approved',
        title: `Scope v1 approved — ${tpl.title}`,
        detail: `${tpl.budget.toLocaleString()} ${tpl.currency} locked with ${primaryFreelancer.name}.`,
      },
      {
        ownerId: client._id,
        type: isCompleted ? 'project_completed' : 'proposal_received',
        title: isCompleted
          ? `Project completed & reviewed (5★)`
          : `New proposal from ${backupFreelancer.name}`,
        detail: isCompleted
          ? `${primaryFreelancer.name} completed all deliverables.`
          : `Offer: ${Math.round(tpl.budget * 1.12).toLocaleString()} ${tpl.currency}`,
      },
    ]);
  }
  console.log(`Seeded ${projectDocs.length} client projects + activity logs.`);

  // Seed 12 WorkRequest transactions between clients & freelancers
  const requestStatuses = [
    'in_progress',
    'negotiating',
    'completed',
    'in_progress',
    'assigned',
    'completed',
    'in_progress',
    'assigned',
    'negotiating',
    'completed',
    'in_progress',
    'negotiating',
  ];

  let requestCount = 0;
  for (let i = 0; i < 12; i++) {
    const client = clientUsers[i % 10];
    const freelancer = freelancerDocs[(i + (i >= 10 ? 2 : 0)) % 10];
    const tpl = PROJECT_TEMPLATES[i % 10];
    const status = requestStatuses[i];
    const budget = i >= 10 ? Math.round(tpl.budget * 0.6) : tpl.budget;
    const hasPendingPriceReq = status === 'negotiating';

    await WorkRequest.create({
      ownerId: client._id,
      freelancerId: freelancer._id,
      title: i >= 10 ? `${tpl.title} — Phase 2` : tpl.title,
      field: freelancer.field,
      description: tpl.text,
      budget,
      currency: tpl.currency,
      status,
      priceChangeRequest: hasPendingPriceReq
        ? {
            requestedBudget: Math.round(budget * 1.15),
            reason: 'Additional integration testing & responsive edge cases requested in brief.',
            status: 'pending',
            requestedAt: new Date(),
          }
        : { status: 'none' },
      messages: [
        {
          sender: 'client',
          text: `Assigned "${i >= 10 ? `${tpl.title} — Phase 2` : tpl.title}" at ${budget.toLocaleString()} ${tpl.currency}.`,
          offerAmount: budget,
        },
        {
          sender: 'freelancer',
          text: hasPendingPriceReq
            ? `Thanks! Requesting a small bump to ${Math.round(budget * 1.15).toLocaleString()} ${tpl.currency} to cover the extra scope.`
            : `Confirmed! Starting milestone 1 and will share updates here.`,
          offerAmount: hasPendingPriceReq ? Math.round(budget * 1.15) : null,
        },
      ],
    });
    requestCount++;
  }
  console.log(`Seeded ${requestCount} work request transactions.`);

  console.log('\nDone!');
  console.log(`Clients:     client1@gmail.com .. client10@gmail.com  | Password: ${CLIENT_PASSWORD}`);
  console.log(`Freelancers: free1@gmail.com   .. free10@gmail.com    | Password: ${FREELANCER_PASSWORD}`);

  await mongoose.disconnect();
}

run().catch(async (err) => {
  console.error('Seed failed:', err);
  await mongoose.disconnect();
  process.exit(1);
});
