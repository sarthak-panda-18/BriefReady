import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import PageHeader from '../components/common/PageHeader.jsx';
import Icon from '../components/common/Icons.jsx';
import ProfileToast from '../components/profile/ProfileToast.jsx';
import TaskForm from '../components/workspace/TaskForm.jsx';
import TaskDetails from '../components/workspace/TaskDetails.jsx';
import {
  fetchFreelancerWorkspaces,
  uploadTaskFile,
} from '../services/workspaceService.js';
import {
  createTask,
  deleteTask,
  fetchTasksByWorkspace,
  updateTask,
  updateTaskStatus,
} from '../services/taskService.js';
import { useFreelancerAuth } from '../context/FreelancerAuthContext.jsx';

const PRIORITY_STYLES = {
  LOW: 'bg-slate-100 text-slate-600',
  MEDIUM: 'bg-sky-50 text-sky-700',
  HIGH: 'bg-amber-50 text-amber-700',
  URGENT: 'bg-rose-50 text-rose-700',
};

const COLUMNS = [
  { key: 'TODO', label: 'TO DO', targetStatus: 'TODO', match: (s) => s === 'TODO' },
  {
    key: 'IN_PROGRESS',
    label: 'IN PROGRESS',
    targetStatus: 'IN_PROGRESS',
    match: (s) => s === 'IN_PROGRESS' || s === 'IN_REVIEW',
  },
  { key: 'DONE', label: 'DONE', targetStatus: 'COMPLETED', match: (s) => s === 'COMPLETED' },
];

function isOverdue(task) {
  if (!task.deadline || task.status === 'COMPLETED') return false;
  return new Date(task.deadline).getTime() < Date.now();
}

export default function TaskBoard() {
  const { getAccessToken } = useFreelancerAuth();

  const [workspaces, setWorkspaces] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [hasProfile, setHasProfile] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [isBusy, setIsBusy] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [toast, setToast] = useState(null);

  const [selectedWorkspaceId, setSelectedWorkspaceId] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [overdueOnly, setOverdueOnly] = useState(false);
  const [dragOverCol, setDragOverCol] = useState(null);

  const [taskFormOpen, setTaskFormOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [newTaskWorkspaceId, setNewTaskWorkspaceId] = useState('');
  const [selectedTask, setSelectedTask] = useState(null);

  const loadAll = useCallback(
    async (signal) => {
      const token = getAccessToken?.() || undefined;
      setIsLoading(true);
      try {
        const wsRes = await fetchFreelancerWorkspaces('current', { token, signal });
        const wsList = wsRes?.data?.workspaces || [];
        setHasProfile(Boolean(wsRes?.data?.hasProfile));
        setWorkspaces(wsList);

        if (wsList.length === 0) {
          setTasks([]);
          return;
        }

        const wsTitleMap = new Map(
          wsList.map((w) => [String(w._id), w.projectId?.title || 'Untitled Project'])
        );

        const taskResults = await Promise.all(
          wsList.map((ws) => fetchTasksByWorkspace(ws._id, {}, { token, signal }))
        );

        const merged = taskResults.flatMap((res) =>
          (res?.data?.tasks || []).map((t) => ({
            ...t,
            projectTitle: wsTitleMap.get(String(t.workspaceId)) || 'Project',
          }))
        );

        setTasks(merged);
        setSelectedTask((prev) =>
          prev ? merged.find((t) => t._id === prev._id) || null : null
        );
      } catch (err) {
        if (err.name !== 'AbortError') {
          setToast({ type: 'error', message: err.message || 'Failed to load task board.' });
        }
      } finally {
        setIsLoading(false);
      }
    },
    [getAccessToken]
  );

  useEffect(() => {
    const controller = new AbortController();
    loadAll(controller.signal);
    return () => controller.abort();
  }, [loadAll]);

  // Scope tasks by selected project workspace first for accurate progress calculation
  const workspaceScopedTasks = useMemo(() => {
    if (!selectedWorkspaceId) return tasks;
    return tasks.filter((t) => String(t.workspaceId) === String(selectedWorkspaceId));
  }, [tasks, selectedWorkspaceId]);

  // Dynamic progress computed from actual MongoDB task statuses
  const progressStats = useMemo(() => {
    const total = workspaceScopedTasks.length;
    const completed = workspaceScopedTasks.filter((t) => t.status === 'COMPLETED').length;
    const inProgress = workspaceScopedTasks.filter(
      (t) => t.status === 'IN_PROGRESS' || t.status === 'IN_REVIEW'
    ).length;
    const pending = total - completed;
    const overdue = workspaceScopedTasks.filter(isOverdue).length;
    const percentage = total === 0 ? 0 : Math.round((completed / total) * 100);
    return { total, completed, inProgress, pending, overdue, percentage };
  }, [workspaceScopedTasks]);

  const filteredTasks = useMemo(() => {
    return workspaceScopedTasks.filter((task) => {
      if (priorityFilter && task.priority !== priorityFilter) return false;
      if (statusFilter && task.status !== statusFilter) return false;
      if (overdueOnly && !isOverdue(task)) return false;
      return true;
    });
  }, [workspaceScopedTasks, priorityFilter, statusFilter, overdueOnly]);

  const openCreateForm = () => {
    const defaultWs = selectedWorkspaceId || workspaces[0]?._id || '';
    if (!defaultWs) {
      setToast({
        type: 'error',
        message: 'Create or launch a project workspace first before adding tasks.',
      });
      return;
    }
    setEditingTask(null);
    setNewTaskWorkspaceId(defaultWs);
    setTaskFormOpen(true);
  };

  const handleSaveTask = async (payload) => {
    setIsBusy(true);
    setToast(null);
    try {
      const token = getAccessToken?.() || undefined;
      if (editingTask) {
        await updateTask(editingTask._id, payload, { token });
        setToast({ type: 'success', message: 'Task updated successfully.' });
      } else {
        const targetWs = newTaskWorkspaceId || selectedWorkspaceId || workspaces[0]?._id;
        await createTask({ workspaceId: targetWs, ...payload }, { token });
        setToast({ type: 'success', message: 'Task created successfully.' });
      }
      await loadAll();
      return true;
    } catch (err) {
      setToast({ type: 'error', message: err.message || 'Failed to save task.' });
      return false;
    } finally {
      setIsBusy(false);
    }
  };

  const handleMoveStatus = async (taskId, nextStatus) => {
    const current = tasks.find((t) => t._id === taskId);
    if (!current || current.status === nextStatus) return;

    setIsBusy(true);
    setToast(null);
    try {
      const token = getAccessToken?.() || undefined;
      await updateTaskStatus(taskId, nextStatus, { token });
      await loadAll();
    } catch (err) {
      setToast({ type: 'error', message: err.message || 'Failed to update task status.' });
    } finally {
      setIsBusy(false);
    }
  };

  const handleDeleteTask = async (taskId) => {
    setIsBusy(true);
    setToast(null);
    try {
      const token = getAccessToken?.() || undefined;
      await deleteTask(taskId, { token });
      setToast({ type: 'success', message: 'Task deleted.' });
      await loadAll();
    } catch (err) {
      setToast({ type: 'error', message: err.message || 'Failed to delete task.' });
    } finally {
      setIsBusy(false);
    }
  };

  const handleUploadTaskFile = async (taskId, file) => {
    setIsUploading(true);
    setToast(null);
    try {
      const token = getAccessToken?.() || undefined;
      await uploadTaskFile(taskId, file, { token });
      setToast({ type: 'success', message: `Attached "${file.name}".` });
      await loadAll();
    } catch (err) {
      setToast({ type: 'error', message: err.message || 'Failed to upload file.' });
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Task Board"
        description="Manage project tasks across To Do, In Progress, and Done columns."
        actions={
          workspaces.length > 0 && (
            <button
              type="button"
              onClick={openCreateForm}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-xs hover:bg-indigo-700"
            >
              <Icon name="plus" className="h-4 w-4" />
              New Task
            </button>
          )
        }
      />

      <ProfileToast toast={toast} onDismiss={() => setToast(null)} />

      {/* Progress Summary */}
      {workspaces.length > 0 && (
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                {selectedWorkspaceId
                  ? 'Selected Project Progress'
                  : 'Overall Task Progress (All Workspaces)'}
              </h3>
              <p className="text-xs text-slate-500">
                Calculated from actual task statuses: (Completed / Total) × 100
              </p>
            </div>
            <span className="text-2xl font-semibold text-indigo-600">
              {progressStats.percentage}%
            </span>
          </div>

          <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-indigo-600 transition-all duration-300"
              style={{ width: `${progressStats.percentage}%` }}
            />
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3 text-center sm:grid-cols-5">
            {[
              ['Total', progressStats.total, 'text-slate-900'],
              ['Completed', progressStats.completed, 'text-emerald-700'],
              ['In Progress', progressStats.inProgress, 'text-indigo-700'],
              ['Pending', progressStats.pending, 'text-slate-700'],
              ['Overdue', progressStats.overdue, progressStats.overdue > 0 ? 'text-rose-600' : 'text-slate-500'],
            ].map(([label, val, tone]) => (
              <div key={label} className="rounded-lg border border-slate-100 bg-slate-50 px-3 py-2">
                <p className="text-[11px] font-medium text-slate-500">{label}</p>
                <p className={`mt-0.5 text-lg font-semibold ${tone}`}>{val}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Filters */}
      {workspaces.length > 0 && (
        <section className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <select
            value={selectedWorkspaceId}
            onChange={(e) => setSelectedWorkspaceId(e.target.value)}
            aria-label="Filter by project"
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700"
          >
            <option value="">All Projects ({workspaces.length})</option>
            {workspaces.map((ws) => (
              <option key={ws._id} value={ws._id}>
                {ws.projectId?.title || 'Project'}
              </option>
            ))}
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            aria-label="Filter by priority"
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700"
          >
            <option value="">All Priorities</option>
            <option value="LOW">Low</option>
            <option value="MEDIUM">Medium</option>
            <option value="HIGH">High</option>
            <option value="URGENT">Urgent</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by status"
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700"
          >
            <option value="">All Statuses</option>
            <option value="TODO">To Do</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="IN_REVIEW">In Review</option>
            <option value="COMPLETED">Completed</option>
          </select>

          <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700">
            <input
              type="checkbox"
              checked={overdueOnly}
              onChange={(e) => setOverdueOnly(e.target.checked)}
            />
            Overdue only
          </label>

          {(selectedWorkspaceId || priorityFilter || statusFilter || overdueOnly) && (
            <button
              type="button"
              onClick={() => {
                setSelectedWorkspaceId('');
                setPriorityFilter('');
                setStatusFilter('');
                setOverdueOnly(false);
              }}
              className="ml-auto text-xs font-medium text-indigo-600 hover:text-indigo-700"
            >
              Clear filters
            </button>
          )}
        </section>
      )}

      {/* Main board / empty states */}
      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-64 animate-pulse rounded-xl border border-slate-200 bg-white" />
          ))}
        </div>
      ) : !hasProfile ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="text-sm font-semibold text-slate-800">No freelancer profile yet</p>
          <p className="mt-1 text-xs text-slate-500">
            Create your profile to start winning projects and managing tasks.
          </p>
          <Link
            to="/freelancer/profile"
            className="mt-4 inline-flex rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
          >
            Go to My Profile
          </Link>
        </div>
      ) : workspaces.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <Icon name="kanban" className="mx-auto h-8 w-8 text-slate-400" />
          <p className="mt-2 text-sm font-semibold text-slate-800">No active project workspaces yet</p>
          <p className="mt-1 text-xs text-slate-500">
            Tasks belong to project workspaces created from approved agreements. Launch a workspace from My Projects to start adding tasks.
          </p>
          <Link
            to="/freelancer/my-projects"
            className="mt-4 inline-flex rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
          >
            Go to My Projects
          </Link>
        </div>
      ) : workspaceScopedTasks.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <Icon name="kanban" className="mx-auto h-8 w-8 text-slate-400" />
          <p className="mt-2 text-sm font-semibold text-slate-800">No tasks yet</p>
          <p className="mt-1 text-xs text-slate-500">
            Create your first task to start tracking progress across To Do, In Progress, and Done.
          </p>
          <button
            type="button"
            onClick={openCreateForm}
            className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
          >
            <Icon name="plus" className="h-4 w-4" />
            Create First Task
          </button>
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-3">
          {COLUMNS.map((col) => {
            const columnTasks = filteredTasks.filter((t) => col.match(t.status));
            const isOver = dragOverCol === col.key;

            return (
              <section
                key={col.key}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOverCol(col.key);
                }}
                onDragLeave={() => setDragOverCol(null)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOverCol(null);
                  const taskId = e.dataTransfer.getData('text/plain');
                  if (taskId) handleMoveStatus(taskId, col.targetStatus);
                }}
                className={`flex min-h-[320px] flex-col rounded-xl border p-3.5 transition-colors ${
                  isOver
                    ? 'border-indigo-400 bg-indigo-50/50'
                    : 'border-slate-200 bg-slate-50/80'
                }`}
              >
                <div className="mb-3 flex items-center justify-between px-1">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-700">
                    {col.label}
                  </h3>
                  <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-600 shadow-xs">
                    {columnTasks.length}
                  </span>
                </div>

                <div className="flex-1 space-y-3">
                  {columnTasks.length === 0 ? (
                    <div className="rounded-lg border border-dashed border-slate-300 px-3 py-8 text-center text-xs text-slate-400">
                      No tasks in {col.label}
                    </div>
                  ) : (
                    columnTasks.map((task) => {
                      const overdue = isOverdue(task);
                      return (
                        <article
                          key={task._id}
                          draggable
                          onDragStart={(e) => e.dataTransfer.setData('text/plain', task._id)}
                          className="cursor-grab rounded-xl border border-slate-200 bg-white p-4 shadow-xs transition-all hover:border-slate-300 hover:shadow-sm active:cursor-grabbing"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span
                                className={`rounded px-2 py-0.5 text-[10px] font-semibold uppercase ${
                                  PRIORITY_STYLES[task.priority] || PRIORITY_STYLES.MEDIUM
                                }`}
                              >
                                {task.priority}
                              </span>
                              {overdue && (
                                <span className="rounded bg-rose-50 px-2 py-0.5 text-[10px] font-semibold uppercase text-rose-700">
                                  Overdue
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingTask(task);
                                  setTaskFormOpen(true);
                                }}
                                className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                                aria-label="Edit task"
                              >
                                <Icon name="edit" className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteTask(task._id)}
                                className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                                aria-label="Delete task"
                              >
                                <Icon name="trash" className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => setSelectedTask(task)}
                            className="mt-2 block w-full text-left text-sm font-semibold text-slate-900 hover:text-indigo-600"
                          >
                            {task.title}
                          </button>

                          {task.description && (
                            <p className="mt-1 line-clamp-2 text-xs text-slate-600">
                              {task.description}
                            </p>
                          )}

                          <p className="mt-2 truncate text-[11px] font-medium text-indigo-600">
                            {task.projectTitle}
                          </p>

                          <div className="mt-2 flex items-center justify-between gap-2 text-[11px] text-slate-500">
                            <span>
                              {task.deadline
                                ? `Due ${new Date(task.deadline).toLocaleDateString('en-US', {
                                    month: 'short',
                                    day: 'numeric',
                                    year: 'numeric',
                                  })}`
                                : 'No deadline'}
                            </span>
                            <span className="font-medium text-slate-600">
                              {task.status.replaceAll('_', ' ')}
                            </span>
                          </div>

                          <select
                            value={task.status}
                            disabled={isBusy}
                            onChange={(e) => handleMoveStatus(task._id, e.target.value)}
                            aria-label={`Change status for ${task.title}`}
                            className="mt-3 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] font-medium text-slate-700"
                          >
                            <option value="TODO">TO DO</option>
                            <option value="IN_PROGRESS">IN PROGRESS</option>
                            <option value="IN_REVIEW">IN REVIEW</option>
                            <option value="COMPLETED">DONE</option>
                          </select>
                        </article>
                      );
                    })
                  )}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {/* Workspace picker when creating from "All Projects" view */}
      {taskFormOpen && !editingTask && workspaces.length > 1 && (
        <div className="fixed bottom-4 left-1/2 z-[60] flex -translate-x-1/2 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs shadow-lg">
          <span className="font-medium text-slate-600">Target Project:</span>
          <select
            value={newTaskWorkspaceId}
            onChange={(e) => setNewTaskWorkspaceId(e.target.value)}
            className="rounded-md border border-slate-200 px-2 py-1 text-xs"
          >
            {workspaces.map((ws) => (
              <option key={ws._id} value={ws._id}>
                {ws.projectId?.title || 'Project'}
              </option>
            ))}
          </select>
        </div>
      )}

      {taskFormOpen && (
        <TaskForm
          task={editingTask}
          isBusy={isBusy}
          onClose={() => {
            setTaskFormOpen(false);
            setEditingTask(null);
          }}
          onSave={handleSaveTask}
        />
      )}

      {selectedTask && (
        <TaskDetails
          task={selectedTask}
          isUploading={isUploading}
          onClose={() => setSelectedTask(null)}
          onUploadFile={handleUploadTaskFile}
        />
      )}
    </div>
  );
}
