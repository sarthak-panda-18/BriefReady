import mongoose from 'mongoose';

const strikeEntrySchema = new mongoose.Schema(
  {
    reason: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    role: {
      type: String,
      enum: ['client', 'freelancer'],
      default: 'client',
    },
    avatarUrl: {
      type: String,
      default: '',
      maxlength: 500000,
    },
    accountType: {
      type: String,
      enum: ['individual', 'company'],
      default: 'individual',
    },
    companyName: {
      type: String,
      default: '',
      trim: true,
      maxlength: 120,
    },
    industry: {
      type: String,
      default: '',
      trim: true,
      maxlength: 80,
    },
    location: {
      type: String,
      default: '',
      trim: true,
      maxlength: 100,
    },
    bio: {
      type: String,
      default: '',
      trim: true,
      maxlength: 400,
    },
    preferredFields: {
      type: [String],
      default: [],
    },
    defaultCurrency: {
      type: String,
      default: '',
      trim: true,
      maxlength: 8,
    },
    strikes: {
      type: Number,
      default: 0,
      min: 0,
    },
    banned: {
      type: Boolean,
      default: false,
    },
    strikeHistory: {
      type: [strikeEntrySchema],
      default: [],
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

export const User = mongoose.models.User || mongoose.model('User', userSchema);
