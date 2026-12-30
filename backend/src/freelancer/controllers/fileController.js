import fs from 'node:fs';
import mongoose from 'mongoose';
import FileAttachment from '../models/FileAttachment.js';
import ProjectWorkspace from '../models/ProjectWorkspace.js';
import Task from '../models/Task.js';
import {
  resolveSafeFilePath,
  sanitizeDisplayFilename,
} from '../services/storageService.js';
import { sendError, sendSuccess } from '../utils/apiResponse.js';

/**
 * POST /api/workspaces/:workspaceId/files
 */
export async function uploadWorkspaceFile(req, res) {
  try {
    const { workspaceId } = req.params;
    if (!mongoose.isValidObjectId(workspaceId)) {
      return sendError(res, 'Invalid workspace ID', 400);
    }

    const workspace = await ProjectWorkspace.findById(workspaceId);
    if (!workspace) {
      if (req.file?.path && fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }
      return sendError(res, 'Workspace not found', 404);
    }

    if (!req.file) {
      return sendError(res, 'No file uploaded', 400);
    }

    const attachment = await FileAttachment.create({
      workspaceId: workspace._id,
      taskId: null,
      originalName: sanitizeDisplayFilename(req.file.originalname),
      storedName: req.file.filename,
      mimeType: req.file.mimetype,
      sizeBytes: req.file.size,
      storageProvider: 'local',
      uploadedByRole: req.user?.role?.toUpperCase() === 'CLIENT' ? 'CLIENT' : 'FREELANCER',
    });

    return sendSuccess(res, { file: attachment }, 'File uploaded successfully', 201);
  } catch (err) {
    if (req.file?.path && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    console.error('[files] uploadWorkspaceFile error:', err.message);
    return sendError(res, 'Failed to save uploaded file metadata', 500);
  }
}

/**
 * POST /api/tasks/:taskId/files
 */
export async function uploadTaskFile(req, res) {
  try {
    const { taskId } = req.params;
    if (!mongoose.isValidObjectId(taskId)) {
      return sendError(res, 'Invalid task ID', 400);
    }

    const task = await Task.findById(taskId);
    if (!task) {
      if (req.file?.path && fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }
      return sendError(res, 'Task not found', 404);
    }

    if (!req.file) {
      return sendError(res, 'No file uploaded', 400);
    }

    const attachment = await FileAttachment.create({
      workspaceId: task.workspaceId,
      taskId: task._id,
      originalName: sanitizeDisplayFilename(req.file.originalname),
      storedName: req.file.filename,
      mimeType: req.file.mimetype,
      sizeBytes: req.file.size,
      storageProvider: 'local',
      uploadedByRole: req.user?.role?.toUpperCase() === 'CLIENT' ? 'CLIENT' : 'FREELANCER',
    });

    task.attachments.push(attachment._id);
    await task.save();

    return sendSuccess(res, { file: attachment, task }, 'Task file uploaded successfully', 201);
  } catch (err) {
    if (req.file?.path && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    console.error('[files] uploadTaskFile error:', err.message);
    return sendError(res, 'Failed to upload task file', 500);
  }
}

/**
 * GET /api/files/:fileId
 * Controlled download route — never exposes raw filesystem paths.
 */
export async function downloadFile(req, res) {
  try {
    const { fileId } = req.params;
    if (!mongoose.isValidObjectId(fileId)) {
      return sendError(res, 'Invalid file ID', 400);
    }

    const attachment = await FileAttachment.findById(fileId).lean();
    if (!attachment) {
      return sendError(res, 'File not found', 404);
    }

    const safePath = resolveSafeFilePath(attachment.storedName);
    if (!safePath || !fs.existsSync(safePath)) {
      return sendError(res, 'Stored file is unavailable', 404);
    }

    res.setHeader('Content-Type', attachment.mimeType);
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${sanitizeDisplayFilename(attachment.originalName)}"`
    );
    return res.sendFile(safePath);
  } catch (err) {
    console.error('[files] downloadFile error:', err.message);
    return sendError(res, 'Failed to download file', 500);
  }
}
