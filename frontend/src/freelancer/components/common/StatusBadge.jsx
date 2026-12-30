const STATUS_STYLES = {
  'In Progress': 'bg-indigo-50 text-indigo-700 border-indigo-200',
  'In Review': 'bg-amber-50 text-amber-700 border-amber-200',
  'Near Completion': 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'On Track': 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'Due Soon': 'bg-rose-50 text-rose-700 border-rose-200',
  default: 'bg-slate-100 text-slate-700 border-slate-200',
};

export default function StatusBadge({ label }) {
  const style = STATUS_STYLES[label] || STATUS_STYLES.default;
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-medium ${style}`}
    >
      {label}
    </span>
  );
}
