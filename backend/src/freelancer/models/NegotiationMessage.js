import mongoose from 'mongoose';

export const SENDER_ROLES = ['FREELANCER', 'CLIENT', 'SYSTEM'];
export const MESSAGE_TYPES = ['TEXT', 'EVENT', 'OFFER_UPDATE', 'AGREEMENT_UPDATE'];

const negotiationMessageSchema = new mongoose.Schema(
  {
    negotiationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Negotiation',
      required: [true, 'Negotiation ID is required'],
      index: true,
    },
    senderId: {
      type: String,
      required: true,
      trim: true,
    },
    senderRole: {
      type: String,
      enum: SENDER_ROLES,
      required: true,
    },
    senderName: {
      type: String,
      trim: true,
      default: '',
    },
    message: {
      type: String,
      required: [true, 'Message content is required'],
      trim: true,
      maxlength: [3000, 'Message must be 3000 characters or fewer'],
    },
    messageType: {
      type: String,
      enum: MESSAGE_TYPES,
      default: 'TEXT',
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    collection: 'negotiation_messages',
  }
);

negotiationMessageSchema.index({ negotiationId: 1, createdAt: 1 });

const NegotiationMessage = mongoose.model('NegotiationMessage', negotiationMessageSchema);

export default NegotiationMessage;
