import mongoose from 'mongoose';

export const NOTIFICATION_TYPES = [
  'NEW_PROPOSAL',
  'PROPOSAL_ACCEPTED',
  'PROPOSAL_REJECTED',
  'NEGOTIATION_MESSAGE',
  'COUNTEROFFER_RECEIVED',
  'AGREEMENT_APPROVED',
  'PROJECT_STARTED',
  'TASK_UPDATED',
  'WORK_SUBMITTED',
  'REVISION_REQUESTED',
  'WORK_APPROVED',
  'DEADLINE_EXTENSION_REQUESTED',
  'DEADLINE_EXTENSION_APPROVED',
  'DEADLINE_EXTENSION_REJECTED',
  'PROJECT_DEADLINE_APPROACHING',
  'REVIEW_RECEIVED',
];

const notificationSchema = new mongoose.Schema(
  {
    recipientId: {
      type: String,
      required: [true, 'Recipient ID is required'],
      trim: true,
      index: true,
    },
    recipientRole: {
      type: String,
      enum: ['CLIENT', 'FREELANCER'],
      default: 'FREELANCER',
      index: true,
    },
    senderId: {
      type: String,
      default: null,
      trim: true,
    },
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'DiscoveryProject',
      default: null,
    },
    type: {
      type: String,
      enum: NOTIFICATION_TYPES,
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 140,
    },
    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
    },
    link: {
      type: String,
      trim: true,
      default: '/',
    },
    isRead: {
      type: Boolean,
      default: false,
      index: true,
    },
    // Optional unique event key to prevent duplicate notifications for the same event
    dedupeKey: {
      type: String,
      default: null,
      unique: true,
      sparse: true,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    collection: 'notifications',
  }
);

notificationSchema.index({ recipientId: 1, isRead: 1, createdAt: -1 });

const Notification = mongoose.model('Notification', notificationSchema);

export default Notification;
