import { useCallback, useEffect, useState } from 'react';
import PageHeader from '../components/common/PageHeader.jsx';

const STATUS_OPTIONS = [
  { value: 'assigned', label: 'Assigned' },
  { value: 'negotiating', label: 'Negotiating' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
];

const STATUS_STYLES = {
  assigned: 'bg-sky-50 text-sky-700 border-sky-200',
  negotiating: 'bg-amber-50 text-amber-700 border-amber-200',
  in_progress: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  cancelled: 'bg-rose-50 text-rose-700 border-rose-200',
};

export default function ClientRequests() {
  const [requests, setRequests] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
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

      setRequests((prev) =>
        prev.map((r) => (r.id === active.id ? data.request : r))
      );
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

      setRequests((prev) =>
        prev.map((r) => (r.id === active.id ? data.request : r))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update status.');
    } finally {
      setUpdatingStatus(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Client Requests"
        description="Respond to clients who assigned requests to you, negotiate pricing, and update progress stages."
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
            When a client finds your profile and assigns a request, it will appear here so you can chat and update progress directly.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Request list */}
          <div className="space-y-2.5 lg:col-span-4">
            {requests.map((req) => {
              const isSelected = req.id === selectedId;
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
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-semibold text-slate-900">{req.title}</p>
                    <span
                      className={`shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-medium capitalize ${
                        STATUS_STYLES[req.status] || 'bg-slate-100 text-slate-700 border-slate-200'
                      }`}
                    >
                      {req.status.replace('_', ' ')}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    From {req.client?.name || 'Client'} · {req.field}
                  </p>
                  <p className="mt-2 text-xs font-semibold text-slate-800">
                    {req.currency} {Number(req.budget || 0).toLocaleString()}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Active conversation */}
          <div className="lg:col-span-8">
            {active && (
              <div className="flex flex-col rounded-xl border border-slate-200 bg-white shadow-xs">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 p-5">
                  <div>
                    <h3 className="text-base font-semibold text-slate-900">{active.title}</h3>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Client: <span className="font-medium text-slate-700">{active.client?.name || 'Client'}</span>
                      {active.client?.email ? ` (${active.client.email})` : ''} · Budget:{' '}
                      <span className="font-semibold text-slate-800">
                        {active.currency} {Number(active.budget || 0).toLocaleString()}
                      </span>
                    </p>
                    <p className="mt-2 text-sm text-slate-700">{active.description}</p>
                  </div>

                  <div className="flex flex-col gap-1">
                    <label htmlFor="req-stage" className="text-[11px] font-medium text-slate-500">
                      Progress Stage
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

                {/* Messages */}
                <div className="max-h-[380px] min-h-[240px] space-y-3 overflow-y-auto p-5">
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
                            <p className={`mt-1 text-xs font-semibold ${isMe ? 'text-indigo-100' : 'text-indigo-700'}`}>
                              Proposed budget: {active.currency} {m.offerAmount.toLocaleString()}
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
                <form onSubmit={handleSendMessage} className="space-y-2 border-t border-slate-200 p-4">
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <input
                      type="text"
                      value={messageText}
                      onChange={(e) => setMessageText(e.target.value)}
                      placeholder="Reply to the client..."
                      className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100"
                    />
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={offerAmount}
                      onChange={(e) => setOfferAmount(e.target.value)}
                      placeholder={`Price (${active.currency}, opt.)`}
                      className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:outline-none sm:w-40"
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
      )}
    </div>
  );
}
