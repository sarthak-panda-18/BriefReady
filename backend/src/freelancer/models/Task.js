import mongoose from 'mongoose';

export const TASK_STATUSES = ['TODO', 'IN_PROGRESS', 'IN_REVIEW', 'COMPLETED'];
export const TASK_PRIORITIES = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'];

const taskSchema = new mongoose.Schema(
  {
    workspaceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ProjectWorkspace',
      required: [true, 'Workspace ID is required'],
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Task title is required'],
      trim: true,
      maxlength: [160, 'Task title must be 160 characters or fewer'],
    },
    description: {
      type: String,
      trim: true,
      default: '',
      maxlength: [2000, 'Task description must be 2000 characters or fewer'],
    },
    status: {
      type: String,
      enum: {
        values: TASK_STATUSES,
        message: 'Invalid task status',
      },
      default: 'TODO',
      index: true,
    },
    priority: {
      type: String,
      enum: {
        values: TASK_PRIORITIES,
        message: 'Invalid task priority',
      },
      default: 'MEDIUM',
      index: true,
    },
    deadline: {
      type: Date,
      default: null,
    },
    attachments: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'FileAttachment',
      },
    ],
    completedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    collection: 'tasks',
  }
);

taskSchema.index({ workspaceId: 1, status: 1 });

const Task = mongoose.model('Task', taskSchema);

export default Task;
