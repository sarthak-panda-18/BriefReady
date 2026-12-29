import mongoose from 'mongoose';

const deliverableSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 160 },
    status: {
      type: String,
      enum: ['todo', 'in_progress', 'done'],
      default: 'todo',
    },
    dueDate: { type: String, default: '' },
  },
  { _id: true }
);

const scopeVersionSchema = new mongoose.Schema(
  {
    version: { type: Number, required: true },
    summary: { type: String, required: true, trim: true },
    deliverables: { type: [String], default: [] },
    budget: { type: Number, default: 0 },
    deadline: { type: String, default: '' },
    note: { type: String, default: 'Initial approved scope' },
    approvedAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const attachmentSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    url: { type: String, default: '', trim: true, maxlength: 500 },
    kind: {
      type: String,
      enum: ['attachment', 'submission'],
      default: 'attachment',
    },
    uploadedBy: { type: String, default: 'Client' },
    note: { type: String, default: '', maxlength: 300 },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const proposalSchema = new mongoose.Schema(
  {
    freelancerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Freelancer',
      required: true,
    },
    freelancerName: { type: String, required: true },
    proposedBudget: { type: Number, required: true, min: 0 },
    proposedDeadline: { type: String, default: '' },
    pitch: { type: String, required: true, trim: true, maxlength: 800 },
    status: {
      type: String,
      enum: ['pending', 'accepted', 'rejected'],
      default: 'pending',
    },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const negotiationEntrySchema = new mongoose.Schema(
  {
    sender: {
      type: String,
      enum: ['client', 'freelancer', 'system'],
      required: true,
    },
    text: { type: String, required: true, trim: true, maxlength: 1000 },
    offerAmount: { type: Number, default: null },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const extensionRequestSchema = new mongoose.Schema(
  {
    requestedBy: { type: String, default: 'Freelancer' },
    requestedDeadline: { type: String, required: true },
    reason: { type: String, required: true, trim: true, maxlength: 500 },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
    },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const clientProjectSchema = new mongoose.Schema(
  {
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    originalText: { type: String, required: true, maxlength: 3000 },
    categories: { type: [String], default: [] },
    subcategories: { type: [String], default: [] },
    skills: { type: [String], default: [] },
    brief: {
      summary: { type: String, default: '' },
      goals: { type: String, default: '' },
      constraints: { type: String, default: '' },
      openQuestions: { type: [String], default: [] },
    },
    deliverables: { type: [deliverableSchema], default: [] },
    budget: { type: Number, default: 0, min: 0 },
    currency: { type: String, default: 'USD', trim: true, maxlength: 8 },
    deadline: { type: String, default: '' },
    status: {
      type: String,
      enum: ['draft', 'approved', 'negotiating', 'in_progress', 'completed', 'cancelled'],
      default: 'draft',
    },
    activeVersion: { type: Number, default: 0 },
    scopeVersions: { type: [scopeVersionSchema], default: [] },
    attachments: { type: [attachmentSchema], default: [] },
    assignedFreelancerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Freelancer',
      default: null,
    },
    proposals: { type: [proposalSchema], default: [] },
    agreement: {
      approved: { type: Boolean, default: false },
      approvedAt: { type: Date, default: null },
      agreedBudget: { type: Number, default: null },
      agreedDeadline: { type: String, default: '' },
      note: { type: String, default: '' },
    },
    negotiationHistory: { type: [negotiationEntrySchema], default: [] },
    extensionRequests: { type: [extensionRequestSchema], default: [] },
    review: {
      rating: { type: Number, min: 1, max: 5, default: null },
      comment: { type: String, default: '', maxlength: 1000 },
      createdAt: { type: Date, default: null },
    },
  },
  { timestamps: true }
);

export const ClientProject =
  mongoose.models.ClientProject ||
  mongoose.model('ClientProject', clientProjectSchema);
