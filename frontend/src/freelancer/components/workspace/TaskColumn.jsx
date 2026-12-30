import { useState } from 'react';
import TaskCard from './TaskCard.jsx';

export default function TaskColumn({
  status,
  label,
  tasks,
  isBusy,
  onMoveStatus,
  onSelectTask,
  onEditTask,
  onDeleteTask,
}) {
  const [isDragOver, setIsDragOver] = useState(false);

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragOver(false);
    const taskId = e.dataTransfer.getData('text/plain');
    if (taskId) {
      onMoveStatus(taskId, status);
    }
  };

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragOver(true);
      }}
      onDragLeave={() => setIsDragOver(false)}
      onDrop={handleDrop}
      className={`flex min-h-[260px] flex-col rounded-xl border p-3 transition-colors ${
        isDragOver
          ? 'border-indigo-400 bg-indigo-50/50'
          : 'border-slate-200 bg-slate-50/80'
      }`}
    >
      <div className="mb-3 flex items-center justify-between px-1">
        <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-700">
          {label}
        </h4>
        <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-600 shadow-xs">
          {tasks.length}
        </span>
      </div>

      <div className="flex-1 space-y-2.5">
        {tasks.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-300 px-3 py-6 text-center text-xs text-slate-400">
            No tasks here
          </div>
        ) : (
          tasks.map((task) => (
            <TaskCard
              key={task._id}
              task={task}
              isBusy={isBusy}
              onMoveStatus={onMoveStatus}
              onSelect={onSelectTask}
              onEdit={onEditTask}
              onDelete={onDeleteTask}
            />
          ))
        )}
      </div>
    </div>
  );
}
