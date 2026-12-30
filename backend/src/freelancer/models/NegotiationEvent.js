import mongoose from 'mongoose';

const negotiationEventSchema = new mongoose.Schema(
  {
    negotiationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Negotiation',
      required: [true, 'Negotiation ID is required'],
      index: true,
    },
    eventType: {
      type: String,
      required: true,
      trim: true,
    },
    actorRole: {
      type: String,
      enum: ['FREELANCER', 'CLIENT', 'SYSTEM'],
      required: true,
    },
    actorId: {
      type: String,
      required: true,
      trim: true,
    },
    previousValue: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    newValue: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    revisionNumber: {
      type: Number,
      default: null,
    },
    relatedEntityType: {
      type: String,
      enum: ['PROPOSAL', 'NEGOTIATION', 'OFFER', 'AGREEMENT', 'MESSAGE'],
      default: 'NEGOTIATION',
    },
    relatedEntityId: {
      type: String,
      default: null,
    },
    summary: {
      type: String,
      required: true,
      trim: true,
      maxlength: [1000, 'Summary must be 1000 characters or fewer'],
    },
  },
  {
    // Append-only audit trail: no updatedAt
    timestamps: { createdAt: true, updatedAt: false },
    collection: 'negotiation_events',
  }
);

negotiationEventSchema.index({ negotiationId: 1, createdAt: 1 });

const NegotiationEvent = mongoose.model('NegotiationEvent', negotiationEventSchema);

export default NegotiationEvent;
