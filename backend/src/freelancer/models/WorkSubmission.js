import mongoose from 'mongoose';

export const SUBMISSION_STATUSES = [
  'SUBMITTED',
  'UNDER_REVIEW',
  'REVISION_REQUESTED',
  'APPROVED',
];

const workSubmissionSchema = new mongoose.Schema(
  {
    workspaceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ProjectWorkspace',
      required: [true, 'Workspace ID is required'],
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
    description: {
      type: String,
      required: [true, 'Submission description is required'],
      trim: true,
      minlength: [10, 'Submission description should be at least 10 characters'],
      maxlength: [3000, 'Submission description must be 3000 characters or fewer'],
    },
    deliverables: {
      type: [String],
      default: [],
    },
    attachments: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'FileAttachment',
      },
    ],
    status: {
      type: String,
      enum: SUBMISSION_STATUSES,
      default: 'SUBMITTED',
      index: true,
    },
    clientFeedback: {
      type: String,
      trim: true,
      default: '',
      maxlength: [2000, 'Client feedback must be 2000 characters or fewer'],
    },
    revisionNumber: {
      type: Number,
      default: 1,
      min: 1,
    },
    submittedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: { createdAt: 'submittedAt', updatedAt: 'updatedAt' },
    collection: 'work_submissions',
  }
);

const WorkSubmission = mongoose.model('WorkSubmission', workSubmissionSchema);

export default WorkSubmission;
