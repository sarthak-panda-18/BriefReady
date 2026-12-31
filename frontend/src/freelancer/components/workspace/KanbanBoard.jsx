import { useMemo, useState } from 'react';
import { AnimatedSelect } from '../../../components/ui/AnimatedSelect.jsx';
import Icon from '../common/Icons.jsx';
import TaskColumn from './TaskColumn.jsx';

const COLUMN_DEFS = [
  { status: 'TODO', label: 'To Do' },
  { status: 'IN_PROGRESS', label: 'In Progress' },
  { status: 'IN_REVIEW', label: 'In Review' },
  { status: 'COMPLETED', label: 'Completed' },
];

export default function KanbanBoard({
  tasks,
  isBusy,
  onCreateClick,
  onMoveStatus,
  onSelectTask,
  onEditTask,
  onDeleteTask,
}) {
  const [priorityFilter, setPriorityFilter] = useState('');
  const [sortBy, setSortBy] = useState('created_desc');

  const processedTasks = useMemo(() => {
    let list = [...tasks];
    if (priorityFilter) {
      list = list.filter((t) => t.priority === priorityFilter);
    }
    list.sort((a, b) => {
      if (sortBy === 'deadline_asc') {
        const da = a.deadline ? new Date(a.deadline).getTime() : Infinity;
        const db = b.deadline ? new Date(b.deadline).getTime() : Infinity;
        return da - db;
      }
      if (sortBy === 'deadline_desc') {
        const da = a.deadline ? new Date(a.deadline).getTime() : 0;
        const db = b.deadline ? new Date(b.deadline).getTime() : 0;
        return db - da;
      }
      if (sortBy === 'created_asc') {
        return new Date(a.createdAt) - new Date(b.createdAt);
      }
      return new Date(b.createdAt) - new Date(a.createdAt);
    });
    return list;
  }, [tasks, priorityFilter, sortBy]);

  return (
    <section className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-base font-semibold text-slate-900">Kanban Task Board</h3>
          <p className="text-xs text-slate-500">Drag cards between columns or use the status selector</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="w-36">
            <AnimatedSelect
              value={priorityFilter}
              onChange={(val) => setPriorityFilter(val)}
              label="Filter tasks by priority"
              options={[
                { value: '', label: 'All priorities' },
                { value: 'LOW', label: 'Low' },
                { value: 'MEDIUM', label: 'Medium' },
                { value: 'HIGH', label: 'High' },
                { value: 'URGENT', label: 'Urgent' },
              ]}
            />
          </div>

          <div className="w-40">
            <AnimatedSelect
              value={sortBy}
              onChange={(val) => setSortBy(val)}
              label="Sort tasks"
              options={[
                { value: 'created_desc', label: 'Newest first' },
                { value: 'created_asc', label: 'Oldest first' },
                { value: 'deadline_asc', label: 'Deadline: Soonest' },
                { value: 'deadline_desc', label: 'Deadline: Latest' },
              ]}
            />
          </div>

          <button
            type="button"
            onClick={onCreateClick}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-medium text-white shadow-xs hover:bg-indigo-700"
          >
            <Icon name="plus" className="h-4 w-4" />
            New Task
          </button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {COLUMN_DEFS.map((col) => (
          <TaskColumn
            key={col.status}
            status={col.status}
            label={col.label}
            tasks={processedTasks.filter((t) => t.status === col.status)}
            isBusy={isBusy}
            onMoveStatus={onMoveStatus}
            onSelectTask={onSelectTask}
            onEditTask={onEditTask}
            onDeleteTask={onDeleteTask}
          />
        ))}
      </div>
    </section>
  );
}
