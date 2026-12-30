import Icon from '../common/Icons.jsx';
import { getFileDownloadUrl } from '../../services/workspaceService.js';

function formatBytes(bytes = 0) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function FileAttachments({ files, isUploading, onUpload }) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold text-slate-900">Workspace Files</h3>
          <p className="text-xs text-slate-500">PDF, Office docs, text, CSV, images, ZIP (max 10 MB)</p>
        </div>

        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800">
          <Icon name="plus" className="h-3.5 w-3.5" />
          {isUploading ? 'Uploading...' : 'Upload File'}
          <input
            type="file"
            className="hidden"
            disabled={isUploading}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onUpload(file);
              e.target.value = '';
            }}
          />
        </label>
      </div>

      {files.length === 0 ? (
        <p className="mt-4 text-xs text-slate-500">No files uploaded yet.</p>
      ) : (
        <ul className="mt-4 divide-y divide-slate-100">
          {files.map((file) => (
            <li key={file._id} className="flex items-center justify-between gap-3 py-2.5 text-xs">
              <div className="flex min-w-0 items-center gap-2.5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
                  <Icon name="fileText" className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <p className="truncate font-medium text-slate-900">{file.originalName}</p>
                  <p className="text-[11px] text-slate-500">
                    {file.mimeType} · {formatBytes(file.sizeBytes)}
                  </p>
                </div>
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
      )}
    </section>
  );
}
