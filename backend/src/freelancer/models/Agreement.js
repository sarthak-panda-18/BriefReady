import mongoose from 'mongoose';

export const AGREEMENT_STATUSES = ['PENDING_APPROVAL', 'AGREED', 'SUPERSEDED', 'CANCELLED'];
export const APPROVAL_STATES = ['PENDING', 'APPROVED'];

const approvalSchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: APPROVAL_STATES,
      default: 'PENDING',
    },
    approvedAt: {
      type: Date,
      default: null,
    },
    approvedBy: {
      type: String,
      default: null,
    },
    revision: {
      type: Number,
      default: null,
    },
  },
  { _id: false }
);

const agreementSchema = new mongoose.Schema(
  {
    negotiationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Negotiation',
      required: true,
      index: true,
    },
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'DiscoveryProject',
      required: true,
      index: true,
    },
    proposalId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Proposal',
      required: true,
      index: true,
    },
    freelancerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'FreelancerProfile',
      required: true,
      index: true,
    },
    clientId: {
      type: String,
      default: null,
    },
    revision: {
      type: Number,
      required: true,
      min: 1,
      default: 1,
    },
    finalBudget: {
      type: Number,
      required: [true, 'Final agreed budget is required'],
      min: [1, 'Final agreed budget must be greater than 0'],
    },
    currency: {
      type: String,
      default: 'USD',
      trim: true,
    },
    finalDeadline: {
      type: Date,
      required: [true, 'Final deadline is required'],
    },
    projectDescription: {
      type: String,
      trim: true,
      default: '',
    },
    agreedDeliverables: {
      type: [String],
      default: [],
    },
    finalScope: {
      type: String,
      trim: true,
      default: '',
    },
    additionalTerms: {
      type: String,
      trim: true,
      default: '',
    },
    freelancerApproval: {
      type: approvalSchema,
      default: () => ({ status: 'PENDING', approvedAt: null, approvedBy: null, revision: null }),
    },
    clientApproval: {
      type: approvalSchema,
      default: () => ({ status: 'PENDING', approvedAt: null, approvedBy: null, revision: null }),
    },
    status: {
      type: String,
      enum: AGREEMENT_STATUSES,
      default: 'PENDING_APPROVAL',
      index: true,
    },
    finalizedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    collection: 'agreements',
  }
);

agreementSchema.index({ negotiationId: 1, revision: 1 }, { unique: true });

const Agreement = mongoose.model('Agreement', agreementSchema);

export default Agreement;
