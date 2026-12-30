import Icon from '../common/Icons.jsx';

export default function ProfileToast({ toast, onDismiss }) {
  if (!toast) return null;

  const isError = toast.type === 'error';

  return (
    <div
      role={isError ? 'alert' : 'status'}
      className={`flex items-start justify-between gap-3 rounded-xl border px-4 py-3 text-sm shadow-xs ${
        isError
          ? 'border-rose-200 bg-rose-50 text-rose-800'
          : 'border-emerald-200 bg-emerald-50 text-emerald-800'
      }`}
    >
      <div className="flex items-start gap-2.5">
        <Icon
          name={isError ? 'alertCircle' : 'checkCircle'}
          className={`mt-0.5 h-4 w-4 shrink-0 ${isError ? 'text-rose-600' : 'text-emerald-600'}`}
        />
        <span>{toast.message}</span>
      </div>
      <button
        type="button"
        onClick={onDismiss}
        className="rounded-md p-0.5 opacity-70 transition-opacity hover:opacity-100"
        aria-label="Dismiss notification"
      >
        <Icon name="x" className="h-4 w-4" />
      </button>
    </div>
  );
}
