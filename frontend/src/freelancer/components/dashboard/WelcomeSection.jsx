import { Link } from 'react-router-dom';
import Icon from '../common/Icons.jsx';

export default function WelcomeSection() {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-7">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">
            Welcome back, Freelancer!
          </h2>
          <p className="mt-1.5 max-w-2xl text-sm text-slate-600">
            Explore new project briefs, stay ahead of upcoming deadlines, and keep your active work organized from one workspace.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Link
            to="/freelancer/discover"
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-xs transition-colors hover:bg-indigo-700"
          >
            <Icon name="compass" className="h-4 w-4" />
            Discover Projects
          </Link>
          <Link
            to="/freelancer/ai-assistant"
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900"
          >
            AI Assistant
          </Link>
        </div>
      </div>
    </section>
  );
}
