import mongoose from 'mongoose';

const pastWorkSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    summary: { type: String, required: true, trim: true },
    year: { type: Number, required: true },
    role: { type: String, default: 'Lead Contributor', trim: true },
    impact: { type: String, default: '', trim: true },
    liveUrl: { type: String, default: '', trim: true },
    tags: { type: [String], default: [] },
  },
  { _id: false }
);

const freelancerSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    headline: { type: String, required: true, trim: true },
    field: { type: String, required: true, trim: true, index: true },
    skills: { type: [String], default: [] },
    rating: { type: Number, default: 0, min: 0, max: 5 },
    completedWorks: { type: Number, default: 0, min: 0 },
    hourlyRate: { type: Number, required: true, min: 1 },
    location: { type: String, default: 'Remote' },
    availability: { type: String, default: 'Available now' },
    avatarInitials: { type: String, required: true },
    accentColor: { type: String, default: '#161513' },
    portfolioUrl: { type: String, default: '', trim: true },
    pastWork: { type: [pastWorkSchema], default: [] },
  },
  { timestamps: true }
);

export const Freelancer =
  mongoose.models.Freelancer || mongoose.model('Freelancer', freelancerSchema);
