import mongoose from 'mongoose';

const appealSchema = new mongoose.Schema(
  {
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    strikeNumber: {
      type: Number,
      required: true,
      min: 1,
      max: 3,
    },
    explanation: {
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
    status: {
      type: String,
      enum: ['pending', 'under_review', 'accepted', 'denied'],
      default: 'pending',
    },
  },
  { timestamps: true }
);

export const Appeal =
  mongoose.models.Appeal || mongoose.model('Appeal', appealSchema);
