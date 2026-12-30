import { useState } from 'react';
import Icon from '../common/Icons.jsx';

const EMPTY_PROJECT = {
  title: '',
  description: '',
  technologiesText: '',
  projectUrl: '',
  githubUrl: '',
  imageUrl: '',
  completionYear: '',
};

const INPUT_CLASS =
  'mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100';

export default function PortfolioSection({ portfolio, isEditing, onChange }) {
  const [showForm, setShowForm] = useState(false);
  const [draft, setDraft] = useState(EMPTY_PROJECT);
  const [formError, setFormError] = useState('');

  const addProject = () => {
    const title = draft.title.trim();
    if (!title) {
      setFormError('Project title is required.');
      return;
    }

    const urlFields = [
      ['Project URL', draft.projectUrl.trim()],
      ['GitHub URL', draft.githubUrl.trim()],
      ['Image URL', draft.imageUrl.trim()],
    ];
    for (const [label, value] of urlFields) {
      if (value && !/^https?:\/\/.+/i.test(value)) {
        setFormError(`${label} must start with http:// or https://`);
        return;
      }
    }

    const technologies = draft.technologiesText
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    const newItem = {
      title,
      description: draft.description.trim(),
      technologies: [...new Set(technologies)],
      projectUrl: draft.projectUrl.trim(),
      githubUrl: draft.githubUrl.trim(),
      imageUrl: draft.imageUrl.trim(),
      completionYear: draft.completionYear ? Number(draft.completionYear) : '',
      // Always External Portfolio for freelancer-added entries
      verificationStatus: 'External Portfolio',
    };

    onChange('portfolio', [...portfolio, newItem]);
    setDraft(EMPTY_PROJECT);
    setFormError('');
    setShowForm(false);
  };

  const removeProject = (index) => {
    onChange(
      'portfolio',
      portfolio.filter((_, i) => i !== index)
    );
  };

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-base font-semibold text-slate-900">Portfolio</h3>
          <p className="text-xs text-slate-500">
            Manually added projects are marked as External Portfolio
          </p>
        </div>

        {isEditing && !showForm && (
          <button
            type="button"
            onClick={() => {
              setDraft(EMPTY_PROJECT);
              setFormError('');
              setShowForm(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-slate-800"
          >
            <Icon name="plus" className="h-4 w-4" />
            Add Portfolio Project
          </button>
        )}
      </div>

      {/* Add external project form */}
      {isEditing && showForm && (
        <div className="mb-5 rounded-xl border border-slate-200 bg-slate-50 p-4">
          <div className="mb-3 flex items-center justify-between">
            <h4 className="text-sm font-semibold text-slate-900">New External Portfolio Project</h4>
            <span className="rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
              External Portfolio
            </span>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Project Title <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={draft.title}
                onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                placeholder="e.g. TaskFlow Kanban App"
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">Completion Year</label>
              <input
                type="number"
                min="1990"
                max={new Date().getFullYear() + 1}
                value={draft.completionYear}
                onChange={(e) => setDraft({ ...draft, completionYear: e.target.value })}
                placeholder="e.g. 2026"
                className={INPUT_CLASS}
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700">Description</label>
              <textarea
                rows={3}
                value={draft.description}
                onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                placeholder="Briefly describe what you built and the outcome."
                className={INPUT_CLASS}
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700">
                Technologies Used (comma-separated)
              </label>
              <input
                type="text"
                value={draft.technologiesText}
                onChange={(e) => setDraft({ ...draft, technologiesText: e.target.value })}
                placeholder="React, Node.js, MongoDB, Tailwind CSS"
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">Project URL</label>
              <input
                type="url"
                value={draft.projectUrl}
                onChange={(e) => setDraft({ ...draft, projectUrl: e.target.value })}
                placeholder="https://example.com"
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                GitHub Repository URL
              </label>
              <input
                type="url"
                value={draft.githubUrl}
                onChange={(e) => setDraft({ ...draft, githubUrl: e.target.value })}
                placeholder="https://github.com/username/repo"
                className={INPUT_CLASS}
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700">
                Thumbnail / Image URL
              </label>
              <input
                type="url"
                value={draft.imageUrl}
                onChange={(e) => setDraft({ ...draft, imageUrl: e.target.value })}
                placeholder="https://example.com/preview.png"
                className={INPUT_CLASS}
              />
            </div>
          </div>

          {formError && <p className="mt-3 text-xs text-rose-600">{formError}</p>}

          <div className="mt-4 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                setFormError('');
              }}
              className="rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={addProject}
              className="rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-indigo-700"
            >
              Add to Portfolio
            </button>
          </div>
        </div>
      )}

      {/* Portfolio list */}
      {portfolio.length === 0 ? (
        <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center">
          <Icon name="briefcase" className="mx-auto h-7 w-7 text-slate-400" />
          <p className="mt-2 text-sm font-medium text-slate-700">No portfolio projects yet</p>
          <p className="mt-1 text-xs text-slate-500">
            Add previous work to showcase your experience. Verified BriefReady projects will appear here automatically in future phases.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {portfolio.map((item, index) => {
            const isVerified = item.verificationStatus === 'BriefReady Verified';

            return (
              <article
                key={item._id || `${item.title}-${index}`}
                className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white"
              >
                {item.imageUrl && (
                  <img
                    src={item.imageUrl}
                    alt={item.title}
                    className="h-36 w-full border-b border-slate-100 object-cover"
                  />
                )}

                <div className="flex flex-1 flex-col p-4">
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="text-sm font-semibold text-slate-900">{item.title}</h4>
                    <span
                      className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                        isVerified
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                          : 'border-slate-200 bg-slate-100 text-slate-600'
                      }`}
                    >
                      {isVerified && <Icon name="shieldCheck" className="h-3 w-3" />}
                      {item.verificationStatus}
                    </span>
                  </div>

                  {item.completionYear && (
                    <p className="mt-0.5 text-xs text-slate-500">Completed {item.completionYear}</p>
                  )}

                  {item.description && (
                    <p className="mt-2 text-xs leading-relaxed text-slate-600">
                      {item.description}
                    </p>
                  )}

                  {item.technologies?.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {item.technologies.map((tech) => (
                        <span
                          key={tech}
                          className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                    <div className="flex items-center gap-3 text-xs">
                      {item.projectUrl && (
                        <a
                          href={item.projectUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 font-medium text-indigo-600 hover:text-indigo-700"
                        >
                          <Icon name="externalLink" className="h-3.5 w-3.5" />
                          Live
                        </a>
                      )}
                      {item.githubUrl && (
                        <a
                          href={item.githubUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 font-medium text-slate-600 hover:text-slate-900"
                        >
                          <Icon name="code" className="h-3.5 w-3.5" />
                          GitHub
                        </a>
                      )}
                    </div>

                    {isEditing && !isVerified && (
                      <button
                        type="button"
                        onClick={() => removeProject(index)}
                        className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-rose-600 transition-colors hover:bg-rose-50"
                      >
                        <Icon name="trash" className="h-3.5 w-3.5" />
                        Remove
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
