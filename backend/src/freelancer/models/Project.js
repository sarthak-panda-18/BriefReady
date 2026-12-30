import mongoose from 'mongoose';

export const PROJECT_EXPERIENCE_LEVELS = ['Beginner', 'Intermediate', 'Advanced', 'Expert'];
export const PROJECT_TYPES = ['Fixed Price', 'Hourly'];
export const PROJECT_STATUSES = ['OPEN', 'IN_PROGRESS', 'CLOSED'];

const milestoneSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    due: { type: String, trim: true, default: '' },
    description: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const structuredBriefSchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: ['approved', 'draft', 'unavailable'],
      default: 'unavailable',
    },
    confirmedRequirements: { type: [String], default: [] },
    unclearRequirements: { type: [String], default: [] },
    missingInformation: { type: [String], default: [] },
    clarificationQuestions: { type: [String], default: [] },
    deliverablesChecklist: { type: [String], default: [] },
  },
  { _id: false }
);

const projectSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Project title is required'],
      trim: true,
      maxlength: [160, 'Project title must be 160 characters or fewer'],
    },
    description: {
      type: String,
      required: [true, 'Project description is required'],
      trim: true,
      maxlength: [4000, 'Project description must be 4000 characters or fewer'],
    },
    category: {
      type: String,
      required: [true, 'Project category is required'],
      trim: true,
      index: true,
    },
    requiredSkills: {
      type: [String],
      default: [],
      validate: {
        validator: (arr) => arr.length <= 25,
        message: 'A project can list up to 25 required skills',
      },
    },
    budget: {
      min: {
        type: Number,
        required: [true, 'Minimum budget is required'],
        min: [0, 'Minimum budget cannot be negative'],
      },
      max: {
        type: Number,
        required: [true, 'Maximum budget is required'],
        min: [0, 'Maximum budget cannot be negative'],
        validate: {
          validator(value) {
            return value >= this.budget.min;
          },
          message: 'Maximum budget must be greater than or equal to minimum budget',
        },
      },
      currency: {
        type: String,
        default: 'USD',
        trim: true,
      },
    },
    duration: {
      type: String,
      required: [true, 'Expected duration is required'],
      trim: true,
    },
    experienceLevel: {
      type: String,
      enum: PROJECT_EXPERIENCE_LEVELS,
      default: 'Intermediate',
    },
    projectType: {
      type: String,
      enum: PROJECT_TYPES,
      default: 'Fixed Price',
    },
    clientInformation: {
      name: { type: String, required: true, trim: true },
      company: { type: String, trim: true, default: '' },
      location: { type: String, trim: true, default: '' },
      projectsPosted: { type: Number, min: 0, default: 1 },
    },
    requirements: {
      type: [String],
      default: [],
    },
    deliverables: {
      type: [String],
      default: [],
    },
    timeline: {
      type: [milestoneSchema],
      default: [],
    },
    // Prepared for future BriefReady AI requirement-analysis module integration.
    // Remains null when no approved client brief exists.
    structuredBrief: {
      type: structuredBriefSchema,
      default: null,
    },
    status: {
      type: String,
      enum: PROJECT_STATUSES,
      default: 'OPEN',
      index: true,
    },
    // Clearly distinguishes seeded development records from real client-created projects
    isSeeded: {
      type: Boolean,
      default: false,
      index: true,
    },
    seedKey: {
      type: String,
      default: null,
      unique: true,
      sparse: true,
    },
  },
  {
    timestamps: true,
    collection: 'discovery_projects',
  }
);

projectSchema.index({ title: 'text', description: 'text', category: 'text', requiredSkills: 'text' });

const Project = mongoose.models.DiscoveryProject || mongoose.model('DiscoveryProject', projectSchema);

export default Project;
