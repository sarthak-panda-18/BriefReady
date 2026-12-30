import mongoose from 'mongoose';

export const REVIEW_TYPES = ['CLIENT_TO_FREELANCER', 'FREELANCER_TO_CLIENT'];
export const REVIEWER_ROLES = ['CLIENT', 'FREELANCER'];

export const CLIENT_TO_FREELANCER_CATEGORIES = [
  'workQuality',
  'communication',
  'timeliness',
  'professionalism',
  'technicalSkills',
];

export const FREELANCER_TO_CLIENT_CATEGORIES = [
  'projectClarity',
  'communication',
  'feedbackQuality',
  'professionalism',
  'paymentReliability',
];

const reviewSchema = new mongoose.Schema(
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
    },
    workspaceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ProjectWorkspace',
      required: [true, 'Workspace ID is required'],
    },
    reviewerId: {
      type: String,
      required: [true, 'Reviewer ID is required'],
      trim: true,
    },
    revieweeId: {
      type: String,
      required: [true, 'Reviewee ID is required'],
      trim: true,
      index: true,
    },
    reviewerRole: {
      type: String,
      enum: REVIEWER_ROLES,
      required: true,
    },
    reviewType: {
      type: String,
      enum: REVIEW_TYPES,
      required: true,
      index: true,
    },
    categoryRatings: {
      type: Map,
      of: {
        type: Number,
        min: [1, 'Each rating must be at least 1'],
        max: [5, 'Each rating cannot exceed 5'],
      },
      required: true,
    },
    // Always computed server-side from categoryRatings
    overallRating: {
      type: Number,
      required: true,
      min: [1, 'Overall rating must be at least 1'],
      max: [5, 'Overall rating cannot exceed 5'],
    },
    comment: {
      type: String,
      required: [true, 'Written review comment is required'],
      trim: true,
      minlength: [10, 'Review comment should be at least 10 characters'],
      maxlength: [2000, 'Review comment must be 2000 characters or fewer'],
    },
    experienceFeedback: {
      type: String,
      trim: true,
      default: '',
      maxlength: [1500, 'Experience feedback must be 1500 characters or fewer'],
    },
  },
  {
    timestamps: true,
    collection: 'reviews',
  }
);

// Prevent duplicate reviews for the same project, reviewer, and reviewType
reviewSchema.index({ projectId: 1, reviewerId: 1, reviewType: 1 }, { unique: true });

const Review = mongoose.model('Review', reviewSchema);

export default Review;
