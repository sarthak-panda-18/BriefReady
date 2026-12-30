import mongoose from 'mongoose';

export const EXPERIENCE_LEVELS = ['Beginner', 'Intermediate', 'Advanced', 'Expert'];
export const AVAILABILITY_STATUSES = ['Available', 'Busy', 'Unavailable'];
export const WORK_PREFERENCES = ['Remote', 'Hybrid', 'On-site'];
export const PORTFOLIO_VERIFICATION_STATUSES = ['External Portfolio', 'BriefReady Verified'];

const URL_REGEX = /^https?:\/\/.+/i;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const portfolioItemSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Portfolio project title is required'],
      trim: true,
      maxlength: [120, 'Project title must be 120 characters or fewer'],
    },
    description: {
      type: String,
      trim: true,
      default: '',
      maxlength: [1500, 'Project description must be 1500 characters or fewer'],
    },
    technologies: {
      type: [String],
      default: [],
      set: (values) =>
        Array.isArray(values)
          ? [...new Set(values.map((v) => String(v).trim()).filter(Boolean))]
          : [],
    },
    projectUrl: {
      type: String,
      trim: true,
      default: '',
      validate: {
        validator: (v) => !v || URL_REGEX.test(v),
        message: 'Project URL must start with http:// or https://',
      },
    },
    githubUrl: {
      type: String,
      trim: true,
      default: '',
      validate: {
        validator: (v) => !v || URL_REGEX.test(v),
        message: 'GitHub URL must start with http:// or https://',
      },
    },
    imageUrl: {
      type: String,
      trim: true,
      default: '',
      validate: {
        validator: (v) => !v || URL_REGEX.test(v),
        message: 'Image URL must start with http:// or https://',
      },
    },
    completionYear: {
      type: Number,
      min: [1990, 'Completion year must be 1990 or later'],
      max: [new Date().getFullYear() + 1, 'Completion year cannot be in the distant future'],
      default: undefined,
    },
    // Platform-controlled field: freelancers may only create "External Portfolio" items.
    // "BriefReady Verified" records will only be created by the future project completion system.
    verificationStatus: {
      type: String,
      enum: PORTFOLIO_VERIFICATION_STATUSES,
      default: 'External Portfolio',
    },
  },
  { _id: true }
);

const freelancerSchema = new mongoose.Schema(
  {
    /**
     * Future integration hook for BriefReady's shared User model.
     * In single-profile development mode, `devProfileKey` is used instead.
     */
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    devProfileKey: {
      type: String,
      default: null,
      unique: true,
      sparse: true,
    },
    personalInfo: {
      fullName: {
        type: String,
        required: [true, 'Full name is required'],
        trim: true,
        maxlength: [100, 'Full name must be 100 characters or fewer'],
      },
      email: {
        type: String,
        required: [true, 'Email address is required'],
        trim: true,
        lowercase: true,
        validate: {
          validator: (v) => EMAIL_REGEX.test(v),
          message: 'Please provide a valid email address',
        },
      },
      phone: {
        type: String,
        trim: true,
        default: '',
        maxlength: [30, 'Phone number must be 30 characters or fewer'],
      },
      location: {
        type: String,
        trim: true,
        default: '',
        maxlength: [120, 'Location must be 120 characters or fewer'],
      },
      profilePicture: {
        type: String,
        trim: true,
        default: '',
        validate: {
          validator: (v) =>
            !v || URL_REGEX.test(v) || /^\/api\/freelancer\/profile\/avatar\/[\w.\-]+$/i.test(v),
          message: 'Profile picture must be a valid image URL or uploaded avatar path',
        },
      },
    },
    professionalDetails: {
      headline: {
        type: String,
        trim: true,
        default: '',
        maxlength: [140, 'Headline must be 140 characters or fewer'],
      },
      about: {
        type: String,
        trim: true,
        default: '',
        maxlength: [2000, 'About section must be 2000 characters or fewer'],
      },
      experienceLevel: {
        type: String,
        enum: {
          values: EXPERIENCE_LEVELS,
          message: 'Invalid experience level',
        },
        default: 'Intermediate',
      },
      yearsOfExperience: {
        type: Number,
        min: [0, 'Years of experience cannot be negative'],
        max: [60, 'Years of experience seems too high'],
        default: 0,
      },
    },
    skills: {
      type: [String],
      default: [],
      validate: {
        validator: (arr) => arr.length <= 50,
        message: 'You can add up to 50 skills',
      },
    },
    interests: {
      type: [String],
      default: [],
      validate: {
        validator: (arr) => arr.length <= 20,
        message: 'You can select up to 20 areas of interest',
      },
    },
    portfolio: {
      type: [portfolioItemSchema],
      default: [],
      validate: {
        validator: (arr) => arr.length <= 30,
        message: 'You can add up to 30 portfolio projects',
      },
    },
    availability: {
      status: {
        type: String,
        enum: {
          values: AVAILABILITY_STATUSES,
          message: 'Invalid availability status',
        },
        default: 'Available',
      },
      preferredWorkingHours: {
        type: String,
        trim: true,
        default: '',
        maxlength: [100, 'Preferred working hours must be 100 characters or fewer'],
      },
      workPreference: {
        type: String,
        enum: {
          values: WORK_PREFERENCES,
          message: 'Invalid work preference',
        },
        default: 'Remote',
      },
      hourlyRate: {
        type: Number,
        min: [0, 'Hourly rate cannot be negative'],
        max: [10000, 'Hourly rate must be 10000 or less'],
        default: null,
      },
    },
    preferences: {
      notifications: {
        proposalUpdates: { type: Boolean, default: true },
        negotiationMessages: { type: Boolean, default: true },
        deadlineReminders: { type: Boolean, default: true },
        workSubmissionUpdates: { type: Boolean, default: true },
        reviewAlerts: { type: Boolean, default: true },
        // Preference only — no external email provider is integrated yet
        emailDigest: { type: Boolean, default: false },
      },
      display: {
        compactMode: { type: Boolean, default: false },
        timezone: { type: String, trim: true, default: 'Asia/Kolkata' },
        currency: {
          type: String,
          enum: ['USD', 'INR', 'EUR', 'GBP'],
          default: 'USD',
        },
        notificationPollingSeconds: {
          type: Number,
          enum: [0, 15, 30, 60],
          default: 30,
        },
      },
    },
  },
  {
    timestamps: true,
    collection: 'freelancer_profiles',
  }
);

const Freelancer = mongoose.models.FreelancerProfile || mongoose.model('FreelancerProfile', freelancerSchema);

export default Freelancer;
