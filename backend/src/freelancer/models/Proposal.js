import mongoose from 'mongoose';

export const PROPOSAL_STATUSES = [
  'PENDING',
  'UNDER_REVIEW',
  'NEGOTIATING',
  'SHORTLISTED',
  'ACCEPTED',
  'REJECTED',
  'WITHDRAWN',
];

const relevantPortfolioRefSchema = new mongoose.Schema(
  {
    portfolioItemId: { type: String, default: '' },
    title: { type: String, required: true, trim: true },
    projectUrl: { type: String, trim: true, default: '' },
    verificationStatus: { type: String, trim: true, default: 'External Portfolio' },
  },
  { _id: false }
);

const proposalSchema = new mongoose.Schema(
  {
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'DiscoveryProject',
      required: [true, 'Project ID is required'],
      index: true,
    },
    freelancerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'FreelancerProfile',
      required: [true, 'Freelancer ID is required'],
      index: true,
    },
    coverLetter: {
      type: String,
      required: [true, 'Cover letter is required'],
      trim: true,
      minlength: [20, 'Cover letter should be at least 20 characters'],
      maxlength: [3000, 'Cover letter must be 3000 characters or fewer'],
    },
    proposedBudget: {
      type: Number,
      required: [true, 'Proposed budget is required'],
      min: [1, 'Proposed budget must be greater than 0'],
      max: [1000000, 'Proposed budget exceeds the allowed limit'],
    },
    estimatedDuration: {
      type: String,
      required: [true, 'Estimated completion time is required'],
      trim: true,
      maxlength: [80, 'Estimated duration must be 80 characters or fewer'],
    },
    proposedApproach: {
      type: String,
      required: [true, 'Proposed approach is required'],
      trim: true,
      minlength: [10, 'Proposed approach should be at least 10 characters'],
      maxlength: [2500, 'Proposed approach must be 2500 characters or fewer'],
    },
    relevantPortfolioProjects: {
      type: [relevantPortfolioRefSchema],
      default: [],
    },
    status: {
      type: String,
      enum: PROPOSAL_STATUSES,
      default: 'PENDING',
    },
    latestClientResponse: {
      type: String,
      trim: true,
      default: '',
      maxlength: [1000, 'Client response must be 1000 characters or fewer'],
    },
    withdrawnAt: {
      type: Date,
      default: null,
    },
    submittedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: { createdAt: 'submittedAt', updatedAt: 'updatedAt' },
    collection: 'proposals',
  }
);

// Database-level guarantee preventing duplicate applications from the same freelancer to the same project
proposalSchema.index({ projectId: 1, freelancerId: 1 }, { unique: true });

const Proposal = mongoose.model('Proposal', proposalSchema);

export default Proposal;
