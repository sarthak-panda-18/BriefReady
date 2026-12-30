import mongoose from 'mongoose';

export const NEGOTIATION_STATUSES = [
  'NOT_STARTED',
  'ACTIVE',
  'AWAITING_FREELANCER',
  'AWAITING_CLIENT',
  'AGREEMENT_PENDING',
  'AGREED',
  'CLOSED',
  'CANCELLED',
];

const negotiationSchema = new mongoose.Schema(
  {
    proposalId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Proposal',
      required: [true, 'Proposal ID is required'],
      unique: true,
      index: true,
    },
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
    clientId: {
      type: String,
      default: null,
      trim: true,
      index: true,
    },
    status: {
      type: String,
      enum: NEGOTIATION_STATUSES,
      default: 'ACTIVE',
      index: true,
    },
    currentRevision: {
      type: Number,
      default: 0,
      min: 0,
    },
    agreedBudget: {
      amount: { type: Number, default: null },
      currency: { type: String, default: 'USD' },
    },
    agreedDeadline: {
      type: Date,
      default: null,
    },
    activeAgreementId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Agreement',
      default: null,
    },
  },
  {
    timestamps: true,
    collection: 'negotiations',
  }
);

const Negotiation = mongoose.model('Negotiation', negotiationSchema);

export default Negotiation;
