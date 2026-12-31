import { useCallback, useEffect, useMemo, useState } from 'react';
import PageHeader from '../components/common/PageHeader.jsx';

const STATUS_OPTIONS = [
  { value: 'assigned', label: 'Assigned' },
  { value: 'negotiating', label: 'Negotiating' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
];

const FILTER_OPTIONS = [
  { value: 'all', label: 'All' },
  { value: 'assigned', label: 'Assigned' },
  { value: 'negotiating', label: 'Negotiating' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'completed', label: 'Completed' },
];

const STATUS_STYLES = {
  assigned: 'bg-sky-50 text-sky-700 border-sky-200',
  negotiating: 'bg-amber-50 text-amber-700 border-amber-200',
  in_progress: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  cancelled: 'bg-rose-50 text-rose-700 border-rose-200',
};

function getInitials(name = 'C') {
  return String(name)
    .split(/\s+/)
    .filter(Boolean)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

export default function ClientRequests() {
  const [requests, setRequests] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [messageText, setMessageText] = useState('');
  const [offerAmount, setOfferAmount] = useState('');
  const [sending, setSending] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const loadRequests = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    try {
      const res = await fetch('/api/requests', { credentials: 'include' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Could not load client requests.');
      }
      const list = data.requests || [];
      setRequests(list);
      setSelectedId((prev) => {
        if (prev && list.some((r) => r.id === prev)) return prev;
        return list[0]?.id || null;
      });
      setError('');
    } catch (err) {
      if (!silent) {
        setError(err instanceof Error ? err.message : 'Failed to load requests.');
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRequests();
    const timer = setInterval(() => loadRequests({ silent: true }), 10000);
    return () => clearInterval(timer);
  }, [loadRequests]);

  const filteredRequests = useMemo(() => {
    if (statusFilter === 'all') return requests;
    return requests.filter((r) => r.status === statusFilter);
  }, [requests, statusFilter]);

  useEffect(() => {
    if (filteredRequests.length > 0 && !filteredRequests.some((r) => r.id === selectedId)) {
      setSelectedId(filteredRequests[0].id);
    }
  }, [filteredRequests, selectedId]);

  const active = requests.find((r) => r.id === selectedId) || null;

  async function handleSendMessage(e) {
    e.preventDefault();
    if (!active || !messageText.trim()) return;
    setSending(true);
    setError('');

    try {
      const body = { text: messageText.trim() };
      if (offerAmount.trim() !== '') {
        const parsed = Number(offerAmount);
        if (Number.isNaN(parsed) || parsed < 0) {
          throw new Error('Proposed budget must be a valid positive number.');
        }
        body.offerAmount = parsed;
      }

      const res = await fetch(`/api/requests/${active.id}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Could not send message.');
      }

      setRequests((prev) => prev.map((r) => (r.id === active.id ? data.request : r)));
      setMessageText('');
      setOfferAmount('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send message.');
    } finally {
      setSending(false);
    }
  }

  async function handleStatusChange(nextStatus) {
    if (!active || active.status === nextStatus) return;
    setUpdatingStatus(true);
    setError('');

    try {
      const res = await fetch(`/api/requests/${active.id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Could not update status.');
      }

      setRequests((prev) => prev.map((r) => (r.id === active.id ? data.request : r)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update status.');
    } finally {
      setUpdatingStatus(false);
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Client Requests"
        description="View assigned requests by client and project, negotiate pricing, and update status."
      />

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          Loading client requests...
        </div>
      ) : requests.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="text-sm font-semibold text-slate-800">No client requests yet</p>
          <p className="mt-1 text-xs text-slate-500">
            Assigned client requests will appear here organized by client and project.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Compact status filter pills */}
          <div className="flex flex-wrap gap-1.5">
            {FILTER_OPTIONS.map((opt) => {
              const count =
                opt.value === 'all'
                  ? requests.length
                  : requests.filter((r) => r.status === opt.value).length;
              const isActive = statusFilter === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setStatusFilter(opt.value)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                    isActive
                      ? 'border-indigo-600 bg-indigo-600 text-white'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <span>{opt.label}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
                      isActive ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Left rail: Client + Project cards */}
            <div className="space-y-2.5 lg:col-span-4">
              {filteredRequests.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center text-xs text-slate-500">
                  No requests match this filter.
                </div>
              ) : (
                filteredRequests.map((req) => {
                  const isSelected = req.id === selectedId;
                  const lastMsg = (req.messages || [])[req.messages.length - 1];
                  const clientName = req.client?.name || 'Client';
                  return (
                    <button
                      key={req.id}
                      type="button"
                      onClick={() => setSelectedId(req.id)}
                      className={`w-full rounded-xl border p-4 text-left transition-colors ${
                        isSelected
                          ? 'border-indigo-300 bg-indigo-50/70 shadow-xs'
                          : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2">
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-[11px] font-semibold text-white">
                            {getInitials(clientName)}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-slate-900">
                              {clientName}
                            </p>
                            {req.client?.email && (
                              <p className="truncate text-[10px] text-slate-500">
                                {req.client.email}
                              </p>
                            )}
                          </div>
                        </div>

                        <span
                          className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold capitalize ${
                            STATUS_STYLES[req.status] || 'border-slate-200 bg-slate-100 text-slate-700'
                          }`}
                        >
                          {req.status.replace('_', ' ')}
                        </span>
                      </div>

                      <div className="mt-2.5 border-t border-slate-100 pt-2">
                        <p className="truncate text-sm font-semibold text-slate-900">
                          {req.title}
                        </p>
                        {lastMsg?.text && (
                          <p className="mt-0.5 line-clamp-1 text-xs text-slate-500">
                            {lastMsg.text}
                          </p>
                        )}
                      </div>

                      <div className="mt-2 flex items-center justify-between text-[11px]">
                        <span className="text-slate-500">{req.field}</span>
                        <span className="font-semibold text-slate-900">
                          {req.currency} {Number(req.budget || 0).toLocaleString()}
                        </span>
                      </div>
                    </button>
                  );
                })
              )}
            </div>

            {/* Right rail: Active thread */}
            <div className="lg:col-span-8">
              {active && (
                <div className="flex flex-col rounded-xl border border-slate-200 bg-white shadow-xs">
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 p-5">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-600">
                          {active.field}
                        </span>
                        <span className="text-xs text-slate-500">
                          Budget:{' '}
                          <strong className="text-slate-900">
                            {active.currency} {Number(active.budget || 0).toLocaleString()}
                          </strong>
                        </span>
                      </div>
                      <h3 className="mt-1.5 text-base font-semibold text-slate-900">
                        {active.title}
                      </h3>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Client:{' '}
                        <span className="font-medium text-slate-800">
                          {active.client?.name || 'Client'}
                        </span>
                        {active.client?.email ? ` · ${active.client.email}` : ''}
                      </p>
                      <p className="mt-2 text-xs leading-relaxed text-slate-600">
                        {active.description}
                      </p>
                    </div>

                    <div className="flex shrink-0 flex-col gap-1">
                      <label htmlFor="req-stage" className="text-[11px] font-medium text-slate-500">
                        Stage
                      </label>
                      <select
                        id="req-stage"
                        value={active.status}
                        disabled={updatingStatus}
                        onChange={(e) => handleStatusChange(e.target.value)}
                        className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-800 focus:border-indigo-400 focus:bg-white focus:outline-none"
                      >
                        {STATUS_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {active.priceChangeRequest?.status === 'pending' && (
                    <div className="mx-5 mt-4 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800">
                      Pending price request:{' '}
                      <strong>
                        {active.currency}{' '}
                        {Number(active.priceChangeRequest.requestedBudget || 0).toLocaleString()}
                      </strong>
                      {active.priceChangeRequest.reason
                        ? ` — ${active.priceChangeRequest.reason}`
                        : ''}
                    </div>
                  )}

                  {/* Messages */}
                  <div className="max-h-[400px] min-h-[260px] space-y-3 overflow-y-auto p-5">
                    {(active.messages || []).map((m) => {
                      if (m.sender === 'system') {
                        return (
                          <div key={m.id} className="text-center">
                            <span className="inline-block rounded-full bg-slate-100 px-3 py-1 text-[11px] text-slate-500">
                              {m.text}
                            </span>
                          </div>
                        );
                      }

                      const isMe = m.sender === 'freelancer';
                      return (
                        <div key={m.id} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                          <div
                            className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                              isMe
                                ? 'bg-indigo-600 text-white'
                                : 'border border-slate-200 bg-slate-50 text-slate-800'
                            }`}
                          >
                            <p className="whitespace-pre-line">{m.text}</p>
                            {typeof m.offerAmount === 'number' && (
                              <p
                                className={`mt-1 text-xs font-semibold ${
                                  isMe ? 'text-indigo-100' : 'text-indigo-700'
                                }`}
                              >
                                Proposed: {active.currency} {m.offerAmount.toLocaleString()}
                              </p>
                            )}
                          </div>
                          <span className="mt-1 px-1 text-[11px] text-slate-400">
                            {isMe ? 'You' : active.client?.name || 'Client'}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  {/* Reply box */}
                  <form onSubmit={handleSendMessage} className="border-t border-slate-200 p-4">
                    <div className="flex flex-col gap-2 sm:flex-row">
                      <input
                        type="text"
                        value={messageText}
                        onChange={(e) => setMessageText(e.target.value)}
                        placeholder={`Reply to ${active.client?.name || 'client'}...`}
                        className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:outline-none"
                      />
                      <input
                        type="number"
                        min="0"
                        step="1"
                        value={offerAmount}
                        onChange={(e) => setOfferAmount(e.target.value)}
                        placeholder={`${active.currency} (opt.)`}
                        className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:outline-none sm:w-36"
                      />
                      <button
                        type="submit"
                        disabled={sending || !messageText.trim()}
                        className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
                      >
                        {sending ? 'Sending...' : 'Send'}
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
