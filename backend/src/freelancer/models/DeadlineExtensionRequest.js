import mongoose from 'mongoose';

export const EXTENSION_STATUSES = ['PENDING', 'APPROVED', 'REJECTED', 'WITHDRAWN'];

const deadlineExtensionRequestSchema = new mongoose.Schema(
  {
    workspaceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ProjectWorkspace',
      required: [true, 'Workspace ID is required'],
    },
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'DiscoveryProject',
      required: [true, 'Project ID is required'],
      index: true,
    },
    agreementId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Agreement',
      required: [true, 'Agreement ID is required'],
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
    },
    previousDeadline: {
      type: Date,
      required: [true, 'Previous deadline is required'],
    },
    requestedDeadline: {
      type: Date,
      required: [true, 'Requested new deadline is required'],
    },
    reason: {
      type: String,
      required: [true, 'Reason for extension is required'],
      trim: true,
      minlength: [10, 'Reason should be at least 10 characters'],
      maxlength: [1000, 'Reason must be 1000 characters or fewer'],
    },
    additionalExplanation: {
      type: String,
      trim: true,
      default: '',
      maxlength: [2000, 'Additional explanation must be 2000 characters or fewer'],
    },
    status: {
      type: String,
      enum: EXTENSION_STATUSES,
      default: 'PENDING',
      index: true,
    },
    rejectionReason: {
      type: String,
      trim: true,
      default: '',
      maxlength: [1000, 'Rejection reason must be 1000 characters or fewer'],
    },
    requestedAt: {
      type: Date,
      default: Date.now,
    },
    decidedAt: {
      type: Date,
      default: null,
    },
    decidedBy: {
      type: String,
      default: null,
      trim: true,
    },
  },
  {
    timestamps: { createdAt: 'requestedAt', updatedAt: 'updatedAt' },
    collection: 'deadline_extension_requests',
  }
);

// Prevent more than one PENDING extension request per workspace at the database level
deadlineExtensionRequestSchema.index(
  { workspaceId: 1 },
  {
    unique: true,
    partialFilterExpression: { status: 'PENDING' },
  }
);

const DeadlineExtensionRequest = mongoose.model(
  'DeadlineExtensionRequest',
  deadlineExtensionRequestSchema
);

export default DeadlineExtensionRequest;
