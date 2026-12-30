import Icon from '../common/Icons.jsx';
import { getFileDownloadUrl } from '../../services/workspaceService.js';

function formatBytes(bytes = 0) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function TaskDetails({ task, isUploading, onClose, onUploadFile }) {
  if (!task) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase">
              <span className="rounded bg-indigo-50 px-2 py-0.5 text-indigo-700">
                {task.status.replaceAll('_', ' ')}
              </span>
              <span className="rounded bg-slate-100 px-2 py-0.5 text-slate-600">
                {task.priority}
              </span>
            </div>
            <h3 className="mt-2 text-lg font-semibold text-slate-900">{task.title}</h3>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
            aria-label="Close task details"
          >
            <Icon name="x" className="h-5 w-5" />
          </button>
        </div>

        <p className="mt-3 whitespace-pre-line text-sm text-slate-600">
          {task.description || 'No description provided.'}
        </p>

        <div className="mt-4 grid grid-cols-2 gap-3 rounded-lg bg-slate-50 p-3 text-xs">
          <div>
            <p className="text-slate-500">Deadline</p>
            <p className="font-semibold text-slate-900">
              {task.deadline
                ? new Date(task.deadline).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })
                : 'Not set'}
            </p>
          </div>
          <div>
            <p className="text-slate-500">Completed</p>
            <p className="font-semibold text-slate-900">
              {task.completedAt
                ? new Date(task.completedAt).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })
                : 'Not completed'}
            </p>
          </div>
        </div>

        {/* Task attachments */}
        <div className="mt-5 border-t border-slate-100 pt-4">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Attachments ({task.attachments?.length || 0})
            </h4>
            <label className="cursor-pointer rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800">
              {isUploading ? 'Uploading...' : 'Attach File'}
              <input
                type="file"
                className="hidden"
                disabled={isUploading}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) onUploadFile(task._id, file);
                  e.target.value = '';
                }}
              />
            </label>
          </div>

          {task.attachments?.length > 0 ? (
            <ul className="mt-3 space-y-2">
              {task.attachments.map((file) => (
                <li
                  key={file._id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-slate-800">{file.originalName}</p>
                    <p className="text-[11px] text-slate-500">
                      {file.mimeType} · {formatBytes(file.sizeBytes)}
                    </p>
                  </div>
                  <a
                    href={getFileDownloadUrl(file._id)}
                    className="shrink-0 font-medium text-indigo-600 hover:text-indigo-700"
                  >
                    Download
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-xs text-slate-500">No files attached to this task.</p>
          )}
        </div>
      </div>
    </div>
  );
}
