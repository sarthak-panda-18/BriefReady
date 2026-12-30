const MS_PER_DAY = 1000 * 60 * 60 * 24;

function startOfUtcDay(date) {
  const d = new Date(date);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
}

/**
 * Computes deadline status & remaining days strictly from actual dates and workspace status.
 */
export function calculateDeadlineInfo({
  originalDeadline,
  currentDeadline,
  workspaceStatus = 'ACTIVE',
  extensionRequests = [],
}) {
  const current = currentDeadline ? new Date(currentDeadline) : null;
  const original = originalDeadline ? new Date(originalDeadline) : current;

  let daysRemaining = null;
  let status = 'ON_TRACK';

  if (current && !Number.isNaN(current.getTime())) {
    daysRemaining = Math.ceil((startOfUtcDay(current) - startOfUtcDay(new Date())) / MS_PER_DAY);
  }

  if (workspaceStatus === 'COMPLETED') {
    status = 'COMPLETED';
  } else if (daysRemaining !== null && daysRemaining < 0) {
    status = 'OVERDUE';
  } else if (daysRemaining !== null && daysRemaining <= 7) {
    status = 'APPROACHING';
  } else {
    status = 'ON_TRACK';
  }

  const sorted = [...extensionRequests].sort(
    (a, b) => new Date(b.requestedAt || b.createdAt) - new Date(a.requestedAt || a.createdAt)
  );

  return {
    originalDeadline: original ? original.toISOString() : null,
    currentDeadline: current ? current.toISOString() : null,
    daysRemaining,
    status,
    extensionRequestCount: sorted.length,
    latestExtensionStatus: sorted[0]?.status || null,
    hasPendingExtension: sorted.some((r) => r.status === 'PENDING'),
    wasExtended: Boolean(
      original && current && current.getTime() > original.getTime()
    ),
  };
}

/**
 * Builds deduplicated deadline alerts for a workspace.
 */
export function buildDeadlineAlerts({ workspace, deadlineInfo, extensionRequests = [] }) {
  const alerts = [];
  const projectTitle = workspace.projectId?.title || 'Project';
  const wsKey = String(workspace._id);

  if (deadlineInfo.status !== 'COMPLETED' && deadlineInfo.daysRemaining !== null) {
    if (deadlineInfo.daysRemaining < 0) {
      alerts.push({
        key: `overdue:${wsKey}`,
        severity: 'high',
        type: 'OVERDUE',
        projectTitle,
        workspaceId: wsKey,
        message: `"${projectTitle}" is overdue by ${Math.abs(deadlineInfo.daysRemaining)} day(s).`,
      });
    } else if (deadlineInfo.daysRemaining === 0) {
      alerts.push({
        key: `due-today:${wsKey}`,
        severity: 'high',
        type: 'DUE_TODAY',
        projectTitle,
        workspaceId: wsKey,
        message: `"${projectTitle}" is due today.`,
      });
    } else if (deadlineInfo.daysRemaining <= 3) {
      alerts.push({
        key: `due-3d:${wsKey}`,
        severity: 'medium',
        type: 'DUE_IN_3_DAYS',
        projectTitle,
        workspaceId: wsKey,
        message: `"${projectTitle}" is due in ${deadlineInfo.daysRemaining} day(s).`,
      });
    } else if (deadlineInfo.daysRemaining <= 7) {
      alerts.push({
        key: `due-7d:${wsKey}`,
        severity: 'info',
        type: 'DUE_IN_7_DAYS',
        projectTitle,
        workspaceId: wsKey,
        message: `"${projectTitle}" is approaching its deadline (${deadlineInfo.daysRemaining} days left).`,
      });
    }
  }

  const pendingReq = extensionRequests.find((r) => r.status === 'PENDING');
  if (pendingReq) {
    alerts.push({
      key: `ext-pending:${pendingReq._id}`,
      severity: 'info',
      type: 'PENDING_EXTENSION',
      projectTitle,
      workspaceId: wsKey,
      message: `Extension request for "${projectTitle}" is awaiting client approval.`,
    });
  }

  const latestApproved = extensionRequests
    .filter((r) => r.status === 'APPROVED')
    .sort((a, b) => new Date(b.decidedAt || 0) - new Date(a.decidedAt || 0))[0];

  if (latestApproved) {
    alerts.push({
      key: `ext-approved:${latestApproved._id}`,
      severity: 'success',
      type: 'APPROVED_EXTENSION',
      projectTitle,
      workspaceId: wsKey,
      message: `Extension approved for "${projectTitle}" (new deadline: ${new Date(latestApproved.requestedDeadline).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}).`,
    });
  }

  // Deduplicate by unique key
  const seen = new Set();
  return alerts.filter((alert) => {
    if (seen.has(alert.key)) return false;
    seen.add(alert.key);
    return true;
  });
}
