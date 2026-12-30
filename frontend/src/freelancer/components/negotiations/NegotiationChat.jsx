import { useState } from 'react';
import Icon from '../common/Icons.jsx';

export default function NegotiationChat({ messages, disabled, isSending, onSend }) {
  const [draft, setDraft] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text) return;
    const ok = await onSend(text);
    if (ok) setDraft('');
  };

  return (
    <section className="flex flex-col rounded-xl border border-slate-200 bg-white shadow-xs">
      <div className="border-b border-slate-200 px-5 py-3.5">
        <h3 className="text-sm font-semibold text-slate-900">Conversation</h3>
        <p className="text-xs text-slate-500">Chronological messages and negotiation events</p>
      </div>

      <div className="max-h-96 min-h-[220px] flex-1 space-y-3 overflow-y-auto p-5">
        {messages.length === 0 ? (
          <div className="py-10 text-center">
            <Icon name="messageSquare" className="mx-auto h-7 w-7 text-slate-300" />
            <p className="mt-2 text-sm font-medium text-slate-700">No messages yet</p>
            <p className="mt-0.5 text-xs text-slate-500">
              Start the conversation to clarify deliverables, budget, or deadlines.
            </p>
          </div>
        ) : (
          messages.map((msg) => {
            if (msg.senderRole === 'SYSTEM' || msg.messageType !== 'TEXT') {
              return (
                <div key={msg._id} className="text-center">
                  <span className="inline-block rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[11px] text-slate-600">
                    {msg.message} ·{' '}
                    {new Date(msg.createdAt).toLocaleTimeString('en-US', {
                      hour: 'numeric',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
              );
            }

            const isFreelancer = msg.senderRole === 'FREELANCER';
            return (
              <div
                key={msg._id}
                className={`flex flex-col ${isFreelancer ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm ${
                    isFreelancer
                      ? 'bg-indigo-600 text-white'
                      : 'border border-slate-200 bg-slate-100 text-slate-900'
                  }`}
                >
                  <p className="whitespace-pre-line">{msg.message}</p>
                </div>
                <span className="mt-1 px-1 text-[11px] text-slate-400">
                  {msg.senderRole === 'CLIENT' ? 'Client' : 'Freelancer'} ·{' '}
                  {new Date(msg.createdAt).toLocaleString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    hour: 'numeric',
                    minute: '2-digit',
                  })}
                </span>
              </div>
            );
          })
        )}
      </div>

      <form onSubmit={handleSubmit} className="flex gap-2 border-t border-slate-200 p-3">
        <input
          type="text"
          value={draft}
          disabled={disabled || isSending}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={
            disabled
              ? 'Messaging is closed for this negotiation.'
              : 'Write a message...'
          }
          className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100 disabled:opacity-60"
        />
        <button
          type="submit"
          disabled={disabled || isSending || !draft.trim()}
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-700 disabled:opacity-50"
        >
          {isSending ? 'Sending...' : 'Send'}
        </button>
      </form>
    </section>
  );
}
