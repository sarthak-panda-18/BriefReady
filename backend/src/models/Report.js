import mongoose from 'mongoose';

const reportSchema = new mongoose.Schema(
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
      default: null,
    },
    freelancerName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    reason: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1500,
    },
    evidenceUrl: {
      type: String,
      default: '',
      trim: true,
      maxlength: 500,
    },
    evidenceNote: {
      type: String,
      default: '',
      trim: true,
      maxlength: 500,
    },
    status: {
      type: String,
      enum: ['submitted', 'under_review', 'resolved'],
      default: 'submitted',
    },
  },
  { timestamps: true }
);

export const Report =
  mongoose.models.Report || mongoose.model('Report', reportSchema);
