import { Link } from 'react-router-dom';
import Icon from '../common/Icons.jsx';

const SEVERITY_STYLES = {
  high: 'border-rose-200 bg-rose-50 text-rose-800',
  medium: 'border-amber-200 bg-amber-50 text-amber-800',
  info: 'border-indigo-200 bg-indigo-50 text-indigo-800',
  success: 'border-emerald-200 bg-emerald-50 text-emerald-800',
};

export default function DeadlineAlerts({ alerts = [] }) {
  if (alerts.length === 0) return null;

  return (
    <section className="space-y-2">
      {alerts.map((alert) => (
        <div
          key={alert.key}
          className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-4 py-2.5 text-xs ${
            SEVERITY_STYLES[alert.severity] || SEVERITY_STYLES.info
          }`}
        >
          <div className="flex items-center gap-2">
            <Icon name="clock" className="h-4 w-4 shrink-0" />
            <span>{alert.message}</span>
          </div>
          {alert.workspaceId && (
            <Link
              to={`/freelancer/my-projects/${alert.workspaceId}`}
              className="font-semibold underline hover:opacity-80"
            >
              Open Workspace
            </Link>
          )}
        </div>
      ))}
    </section>
  );
}
