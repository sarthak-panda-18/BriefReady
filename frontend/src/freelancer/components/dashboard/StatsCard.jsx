import Icon from '../common/Icons.jsx';

const TONE_STYLES = {
  indigo: 'bg-indigo-50 text-indigo-600',
  amber: 'bg-amber-50 text-amber-600',
  emerald: 'bg-emerald-50 text-emerald-600',
  rose: 'bg-rose-50 text-rose-600',
};

export default function StatsCard({ icon, label, value, helper, tone = 'indigo' }) {
  const iconTone = TONE_STYLES[tone] || TONE_STYLES.indigo;

  return (
    <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs transition-shadow hover:shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-slate-600">{label}</p>
          <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">{value}</p>
        </div>
        <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${iconTone}`}>
          <Icon name={icon} className="h-5 w-5" />
        </div>
      </div>
      {helper && <p className="mt-3 text-xs text-slate-500">{helper}</p>}
    </article>
  );
}
