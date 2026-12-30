import mongoose from 'mongoose';

export const MILESTONE_STATUSES = ['PENDING', 'IN_PROGRESS', 'COMPLETED'];

const milestoneSchema = new mongoose.Schema(
  {
    workspaceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ProjectWorkspace',
      required: [true, 'Workspace ID is required'],
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Milestone title is required'],
      trim: true,
      maxlength: [160, 'Milestone title must be 160 characters or fewer'],
    },
    description: {
      type: String,
      trim: true,
      default: '',
      maxlength: [1500, 'Milestone description must be 1500 characters or fewer'],
    },
    targetDate: {
      type: Date,
      required: [true, 'Target date is required'],
    },
    deliverables: {
      type: [String],
      default: [],
    },
    status: {
      type: String,
      enum: MILESTONE_STATUSES,
      default: 'PENDING',
    },
    completedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    collection: 'milestones',
  }
);

const Milestone = mongoose.model('Milestone', milestoneSchema);

export default Milestone;
