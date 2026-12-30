import mongoose from 'mongoose';
import Task, { TASK_PRIORITIES, TASK_STATUSES } from '../models/Task.js';
import ProjectWorkspace from '../models/ProjectWorkspace.js';
import { calculateTaskProgress } from '../utils/progressCalculator.js';
import { sendError, sendSuccess } from '../utils/apiResponse.js';

async function getWorkspaceProgress(workspaceId) {
  const tasks = await Task.find({ workspaceId }).select('status').lean();
  return calculateTaskProgress(tasks);
}

/**
 * POST /api/tasks
 */
export async function createTask(req, res) {
  try {
    const { workspaceId, title, description = '', status = 'TODO', priority = 'MEDIUM', deadline } =
      req.body || {};

    if (!workspaceId || !mongoose.isValidObjectId(workspaceId)) {
      return sendError(res, 'A valid workspace ID is required', 400);
    }

    const workspace = await ProjectWorkspace.findById(workspaceId);
    if (!workspace) {
      return sendError(res, 'Workspace not found', 404);
    }

    if (!TASK_STATUSES.includes(status)) {
      return sendError(res, `Invalid task status "${status}".`, 400);
    }

    if (!TASK_PRIORITIES.includes(priority)) {
      return sendError(res, `Invalid task priority "${priority}".`, 400);
    }

    let deadlineDate = null;
    if (deadline) {
      deadlineDate = new Date(deadline);
      if (Number.isNaN(deadlineDate.getTime())) {
        return sendError(res, 'Invalid task deadline date', 400);
      }
    }

    const task = await Task.create({
      workspaceId: workspace._id,
      title: String(title ?? '').trim(),
      description: String(description ?? '').trim(),
      status,
      priority,
      deadline: deadlineDate,
      completedAt: status === 'COMPLETED' ? new Date() : null,
    });

    const progress = await getWorkspaceProgress(workspace._id);

    return sendSuccess(res, { task, progress }, 'Task created successfully', 201);
  } catch (err) {
    if (err.name === 'ValidationError') {
      const details = Object.values(err.errors || {}).map((e) => e.message);
      return sendError(res, details[0] || 'Invalid task data', 400, details);
    }
    console.error('[tasks] createTask error:', err.message);
    return sendError(res, 'Failed to create task', 500);
  }
}

/**
 * GET /api/tasks/workspace/:workspaceId
 * Supports query params: status, priority, sort (deadline_asc | deadline_desc | created_desc | created_asc)
 */
export async function getTasksByWorkspace(req, res) {
  try {
    const { workspaceId } = req.params;
    if (!mongoose.isValidObjectId(workspaceId)) {
      return sendError(res, 'Invalid workspace ID', 400);
    }

    const { status, priority, sort = 'created_desc' } = req.query;
    const filter = { workspaceId };

    if (status && TASK_STATUSES.includes(status)) filter.status = status;
    if (priority && TASK_PRIORITIES.includes(priority)) filter.priority = priority;

    let sortOption = { createdAt: -1 };
    if (sort === 'created_asc') sortOption = { createdAt: 1 };
    if (sort === 'deadline_asc') sortOption = { deadline: 1, createdAt: -1 };
    if (sort === 'deadline_desc') sortOption = { deadline: -1, createdAt: -1 };

    const [tasks, progress] = await Promise.all([
      Task.find(filter)
        .populate('attachments', 'originalName mimeType sizeBytes uploadedAt')
        .sort(sortOption)
        .lean(),
      getWorkspaceProgress(workspaceId),
    ]);

    return sendSuccess(res, { tasks, progress }, 'Tasks retrieved successfully');
  } catch (err) {
    console.error('[tasks] getTasksByWorkspace error:', err.message);
    return sendError(res, 'Failed to retrieve tasks', 500);
  }
}

/**
 * GET /api/tasks/:taskId
 */
export async function getTaskById(req, res) {
  try {
    const { taskId } = req.params;
    if (!mongoose.isValidObjectId(taskId)) {
      return sendError(res, 'Invalid task ID', 400);
    }

    const task = await Task.findById(taskId)
      .populate('attachments', 'originalName mimeType sizeBytes uploadedAt')
      .lean();

    if (!task) {
      return sendError(res, 'Task not found', 404);
    }

    return sendSuccess(res, { task }, 'Task retrieved successfully');
  } catch (err) {
    console.error('[tasks] getTaskById error:', err.message);
    return sendError(res, 'Failed to retrieve task', 500);
  }
}

/**
 * PUT /api/tasks/:taskId
 */
export async function updateTask(req, res) {
  try {
    const { taskId } = req.params;
    if (!mongoose.isValidObjectId(taskId)) {
      return sendError(res, 'Invalid task ID', 400);
    }

    const task = await Task.findById(taskId);
    if (!task) {
      return sendError(res, 'Task not found', 404);
    }

    const { title, description, status, priority, deadline } = req.body || {};

    if (title !== undefined) task.title = String(title).trim();
    if (description !== undefined) task.description = String(description).trim();

    if (status !== undefined) {
      if (!TASK_STATUSES.includes(status)) {
        return sendError(res, `Invalid task status "${status}".`, 400);
      }
      task.status = status;
      task.completedAt = status === 'COMPLETED' ? task.completedAt || new Date() : null;
    }

    if (priority !== undefined) {
      if (!TASK_PRIORITIES.includes(priority)) {
        return sendError(res, `Invalid task priority "${priority}".`, 400);
      }
      task.priority = priority;
    }

    if (deadline !== undefined) {
      if (!deadline) {
        task.deadline = null;
      } else {
        const d = new Date(deadline);
        if (Number.isNaN(d.getTime())) {
          return sendError(res, 'Invalid task deadline date', 400);
        }
        task.deadline = d;
      }
    }

    await task.save();
    await task.populate('attachments', 'originalName mimeType sizeBytes uploadedAt');
    const progress = await getWorkspaceProgress(task.workspaceId);

    return sendSuccess(res, { task, progress }, 'Task updated successfully');
  } catch (err) {
    if (err.name === 'ValidationError') {
      const details = Object.values(err.errors || {}).map((e) => e.message);
      return sendError(res, details[0] || 'Invalid task data', 400, details);
    }
    console.error('[tasks] updateTask error:', err.message);
    return sendError(res, 'Failed to update task', 500);
  }
}

/**
 * PATCH /api/tasks/:taskId/status
 */
export async function updateTaskStatus(req, res) {
  try {
    const { taskId } = req.params;
    const { status } = req.body || {};

    if (!mongoose.isValidObjectId(taskId)) {
      return sendError(res, 'Invalid task ID', 400);
    }

    if (!TASK_STATUSES.includes(status)) {
      return sendError(
        res,
        `Invalid task status "${status}". Allowed: ${TASK_STATUSES.join(', ')}.`,
        400
      );
    }

    const task = await Task.findById(taskId);
    if (!task) {
      return sendError(res, 'Task not found', 404);
    }

    task.status = status;
    task.completedAt = status === 'COMPLETED' ? task.completedAt || new Date() : null;
    await task.save();

    const progress = await getWorkspaceProgress(task.workspaceId);

    return sendSuccess(res, { task, progress }, 'Task status updated');
  } catch (err) {
    console.error('[tasks] updateTaskStatus error:', err.message);
    return sendError(res, 'Failed to update task status', 500);
  }
}

/**
 * DELETE /api/tasks/:taskId
 */
export async function deleteTask(req, res) {
  try {
    const { taskId } = req.params;
    if (!mongoose.isValidObjectId(taskId)) {
      return sendError(res, 'Invalid task ID', 400);
    }

    const deleted = await Task.findByIdAndDelete(taskId);
    if (!deleted) {
      return sendError(res, 'Task not found', 404);
    }

    const progress = await getWorkspaceProgress(deleted.workspaceId);

    return sendSuccess(res, { deletedId: deleted._id, progress }, 'Task deleted successfully');
  } catch (err) {
    console.error('[tasks] deleteTask error:', err.message);
    return sendError(res, 'Failed to delete task', 500);
  }
}
