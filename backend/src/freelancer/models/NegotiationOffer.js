import mongoose from 'mongoose';

export const OFFER_TYPES = ['BUDGET', 'DEADLINE'];
export const OFFER_STATUSES = ['PENDING', 'ACCEPTED', 'REJECTED', 'SUPERSEDED'];
export const OFFER_ACTORS = ['FREELANCER', 'CLIENT'];

const negotiationOfferSchema = new mongoose.Schema(
  {
    negotiationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Negotiation',
      required: [true, 'Negotiation ID is required'],
      index: true,
    },
    offerType: {
      type: String,
      enum: OFFER_TYPES,
      required: true,
    },
    previousValue: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    proposedValue: {
      type: mongoose.Schema.Types.Mixed,
      required: [true, 'Proposed value is required'],
    },
    currency: {
      type: String,
      default: 'USD',
      trim: true,
    },
    reason: {
      type: String,
      required: [true, 'Reason for change is required'],
      trim: true,
      maxlength: [1000, 'Reason must be 1000 characters or fewer'],
    },
    proposedBy: {
      type: String,
      enum: OFFER_ACTORS,
      required: true,
    },
    proposedById: {
      type: String,
      required: true,
      trim: true,
    },
    status: {
      type: String,
      enum: OFFER_STATUSES,
      default: 'PENDING',
    },
    respondedBy: {
      type: String,
      default: null,
    },
    respondedByRole: {
      type: String,
      enum: [...OFFER_ACTORS, null],
      default: null,
    },
    respondedAt: {
      type: Date,
      default: null,
    },
    revisionNumber: {
      type: Number,
      required: true,
      min: 1,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    collection: 'negotiation_offers',
  }
);

negotiationOfferSchema.index({ negotiationId: 1, revisionNumber: 1 }, { unique: true });

const NegotiationOffer = mongoose.model('NegotiationOffer', negotiationOfferSchema);

export default NegotiationOffer;
