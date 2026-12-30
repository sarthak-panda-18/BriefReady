import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-xs">
      <p className="text-sm font-semibold text-indigo-600">404</p>
      <h2 className="mt-1 text-xl font-semibold text-slate-900">Page not found</h2>
      <p className="mt-2 text-sm text-slate-600">
        The requested route does not exist in the Freelancer Dashboard.
      </p>
      <Link
        to="/freelancer"
        className="mt-5 inline-flex items-center rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-700"
      >
        Back to Overview
      </Link>
    </section>
  );
}
