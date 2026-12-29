import mongoose from 'mongoose';

export const REQUEST_STATUSES = [
  'assigned',
  'negotiating',
  'in_progress',
  'completed',
  'cancelled',
];

const negotiationMessageSchema = new mongoose.Schema(
  {
    sender: {
      type: String,
      enum: ['client', 'freelancer', 'system'],
      required: true,
    },
    text: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000,
    },
    offerAmount: {
      type: Number,
      default: null,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
);

const workRequestSchema = new mongoose.Schema(
  {
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    freelancerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Freelancer',
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    field: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000,
    },
    budget: {
      type: Number,
      required: true,
      min: 0,
    },
    currency: {
      type: String,
      default: 'USD',
      trim: true,
      maxlength: 8,
    },
    status: {
      type: String,
      enum: REQUEST_STATUSES,
      default: 'assigned',
    },
    priceChangeRequest: {
      requestedBudget: { type: Number, default: null },
      reason: { type: String, default: '', trim: true, maxlength: 500 },
      status: {
        type: String,
        enum: ['none', 'pending', 'approved', 'rejected'],
        default: 'none',
      },
      requestedAt: { type: Date, default: null },
    },
    messages: {
      type: [negotiationMessageSchema],
      default: [],
    },
  },
  { timestamps: true }
);

export const WorkRequest =
  mongoose.models.WorkRequest || mongoose.model('WorkRequest', workRequestSchema);
