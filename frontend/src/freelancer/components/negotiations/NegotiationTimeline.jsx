export default function NegotiationTimeline({ events }) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
      <div className="mb-4">
        <h3 className="text-sm font-semibold text-slate-900">Negotiation Audit Trail</h3>
        <p className="text-xs text-slate-500">Immutable chronological record of all revisions & decisions</p>
      </div>

      {events.length === 0 ? (
        <p className="text-xs text-slate-500">No negotiation events recorded yet.</p>
      ) : (
        <ol className="space-y-3 border-l border-slate-200 pl-4">
          {events.map((event) => (
            <li key={event._id} className="relative text-xs">
              <span
                className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-indigo-500"
                aria-hidden="true"
              />
              <p className="font-medium text-slate-900">{event.summary}</p>
              <p className="mt-0.5 text-[11px] text-slate-500">
                {event.actorRole} · {event.eventType} ·{' '}
                {new Date(event.createdAt).toLocaleString('en-US', {
                  month: 'short',
                  day: 'numeric',
                  hour: 'numeric',
                  minute: '2-digit',
                })}
              </p>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
