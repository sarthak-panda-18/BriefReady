import mongoose from 'mongoose';

/**
 * Stores metadata for uploaded files only.
 * Actual binary contents live in the abstracted storage provider (local disk in dev,
 * swappable to S3/GCS/Cloudinary later without changing API consumers).
 */
const fileAttachmentSchema = new mongoose.Schema(
  {
    workspaceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ProjectWorkspace',
      required: true,
      index: true,
    },
    taskId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Task',
      default: null,
      index: true,
    },
    submissionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'WorkSubmission',
      default: null,
    },
    originalName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 255,
    },
    storedName: {
      type: String,
      required: true,
      trim: true,
      unique: true,
    },
    mimeType: {
      type: String,
      required: true,
      trim: true,
    },
    sizeBytes: {
      type: Number,
      required: true,
      min: 0,
    },
    storageProvider: {
      type: String,
      enum: ['local', 'cloud'],
      default: 'local',
    },
    uploadedByRole: {
      type: String,
      enum: ['FREELANCER', 'CLIENT'],
      default: 'FREELANCER',
    },
  },
  {
    timestamps: { createdAt: 'uploadedAt', updatedAt: false },
    collection: 'file_attachments',
  }
);

const FileAttachment = mongoose.model('FileAttachment', fileAttachmentSchema);

export default FileAttachment;
