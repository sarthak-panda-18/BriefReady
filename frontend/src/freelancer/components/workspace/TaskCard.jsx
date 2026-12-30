import Icon from '../common/Icons.jsx';

const PRIORITY_STYLES = {
  LOW: 'bg-slate-100 text-slate-600',
  MEDIUM: 'bg-sky-50 text-sky-700',
  HIGH: 'bg-amber-50 text-amber-700',
  URGENT: 'bg-rose-50 text-rose-700',
};

const COLUMNS = ['TODO', 'IN_PROGRESS', 'IN_REVIEW', 'COMPLETED'];

export default function TaskCard({
  task,
  isBusy,
  onMoveStatus,
  onSelect,
  onEdit,
  onDelete,
}) {
  return (
    <article
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData('text/plain', task._id);
      }}
      className="cursor-grab rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs transition-all hover:border-slate-300 hover:shadow-sm active:cursor-grabbing"
    >
      <div className="flex items-start justify-between gap-2">
        <span
          className={`inline-flex rounded-md px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
            PRIORITY_STYLES[task.priority] || PRIORITY_STYLES.MEDIUM
          }`}
        >
          {task.priority}
        </span>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onEdit(task)}
            className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Edit task"
          >
            <Icon name="edit" className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onDelete(task._id)}
            className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
            aria-label="Delete task"
          >
            <Icon name="trash" className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <button
        type="button"
        onClick={() => onSelect(task)}
        className="mt-2 block w-full text-left text-sm font-semibold text-slate-900 hover:text-indigo-600"
      >
        {task.title}
      </button>

      {task.description && (
        <p className="mt-1 line-clamp-2 text-xs text-slate-600">{task.description}</p>
      )}

      <div className="mt-3 flex items-center justify-between gap-2 text-[11px] text-slate-500">
        <span>
          {task.deadline
            ? new Date(task.deadline).toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
              })
            : 'No deadline'}
        </span>
        {task.attachments?.length > 0 && (
          <span className="inline-flex items-center gap-1 font-medium text-slate-600">
            <Icon name="fileText" className="h-3 w-3" />
            {task.attachments.length}
          </span>
        )}
      </div>

      <select
        value={task.status}
        disabled={isBusy}
        onChange={(e) => onMoveStatus(task._id, e.target.value)}
        aria-label={`Change status for ${task.title}`}
        className="mt-3 w-full rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-700 focus:border-indigo-400 focus:outline-none"
      >
        {COLUMNS.map((status) => (
          <option key={status} value={status}>
            {status.replaceAll('_', ' ')}
          </option>
        ))}
      </select>
    </article>
  );
}
