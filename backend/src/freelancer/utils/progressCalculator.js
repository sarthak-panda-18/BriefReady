/**
 * Dynamic project progress calculation.
 *
 * Formula: Project Progress = (Completed Tasks / Total Tasks) × 100
 * Safely handles zero-task projects without division by zero.
 * Milestone completion is tracked separately and never conflated with task progress.
 */
export function calculateTaskProgress(tasks = []) {
  const list = Array.isArray(tasks) ? tasks : [];
  const totalTasks = list.length;

  let todoTasks = 0;
  let inProgressTasks = 0;
  let inReviewTasks = 0;
  let completedTasks = 0;

  for (const task of list) {
    if (task.status === 'COMPLETED') completedTasks += 1;
    else if (task.status === 'IN_PROGRESS') inProgressTasks += 1;
    else if (task.status === 'IN_REVIEW') inReviewTasks += 1;
    else todoTasks += 1;
  }

  const pendingTasks = totalTasks - completedTasks;
  const percentage =
    totalTasks === 0 ? 0 : Math.round((completedTasks / totalTasks) * 100);

  return {
    totalTasks,
    completedTasks,
    inProgressTasks,
    inReviewTasks,
    todoTasks,
    pendingTasks,
    percentage,
    formula: '(Completed Tasks / Total Tasks) × 100',
  };
}

export function calculateMilestoneSummary(milestones = []) {
  const list = Array.isArray(milestones) ? milestones : [];
  const total = list.length;
  const completed = list.filter((m) => m.status === 'COMPLETED').length;
  const inProgress = list.filter((m) => m.status === 'IN_PROGRESS').length;
  const pending = list.filter((m) => m.status === 'PENDING').length;

  return {
    total,
    completed,
    inProgress,
    pending,
    percentage: total === 0 ? 0 : Math.round((completed / total) * 100),
  };
}
