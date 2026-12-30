import mongoose from 'mongoose';

export const WORKSPACE_STATUSES = ['ACTIVE', 'IN_REVIEW', 'COMPLETED', 'ON_HOLD'];

const projectWorkspaceSchema = new mongoose.Schema(
  {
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
      unique: true,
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
    status: {
      type: String,
      enum: WORKSPACE_STATUSES,
      default: 'ACTIVE',
      index: true,
    },
    startDate: {
      type: Date,
      default: Date.now,
    },
    deadline: {
      type: Date,
      required: [true, 'Project deadline is required'],
    },
  },
  {
    timestamps: true,
    collection: 'project_workspaces',
  }
);

const ProjectWorkspace = mongoose.model('ProjectWorkspace', projectWorkspaceSchema);

export default ProjectWorkspace;
