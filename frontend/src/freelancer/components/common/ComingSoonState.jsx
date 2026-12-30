import Icon from './Icons.jsx';

export default function ComingSoonState({
  icon = 'sparkles',
  title,
  description,
  phase = 'Upcoming Phase',
  plannedFeatures = [],
}) {
  return (
    <section className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center shadow-xs sm:px-10">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
        <Icon name={icon} className="h-6 w-6" />
      </div>

      <span className="mt-4 inline-flex items-center rounded-full border border-indigo-100 bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700">
        {phase}
      </span>

      <h2 className="mt-3 text-lg font-semibold text-slate-900">{title}</h2>
      <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-slate-600">
        {description}
      </p>

      {plannedFeatures.length > 0 && (
        <div className="mx-auto mt-6 max-w-lg rounded-xl border border-slate-200 bg-slate-50 p-4 text-left">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Planned capabilities
          </p>
          <ul className="mt-2.5 grid gap-2 sm:grid-cols-2">
            {plannedFeatures.map((feature) => (
              <li key={feature} className="flex items-start gap-2 text-sm text-slate-700">
                <Icon name="checkCircle" className="mt-0.5 h-4 w-4 shrink-0 text-indigo-500" />
                <span>{feature}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
