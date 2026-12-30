import { useState } from 'react';

const SUGGESTED_PROMPTS = [
  'Summarize the project requirements and deliverables.',
  'What should I work on next?',
  'Which tasks are overdue or at risk?',
  'Suggest a clear implementation approach.',
];

function renderInline(text) {
  const parts = String(text || '').split(/(\*\*[^*]+\*\*|__[^_]+__|`[^`]+`)/g);
  return parts.map((part, i) => {
    if ((part.startsWith('**') && part.endsWith('**')) || (part.startsWith('__') && part.endsWith('__'))) {
      return (
        <strong key={i} className="font-semibold text-slate-900">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code key={i} className="rounded bg-slate-200/70 px-1 py-0.5 font-mono text-xs text-slate-800">
          {part.slice(1, -1)}
        </code>
      );
    }
    return part;
  });
}

function FormattedMessage({ content }) {
  const lines = String(content || '').replace(/\r\n/g, '\n').split('\n');
  const blocks = [];
  let listItems = [];
  let listType = null;

  const flushList = () => {
    if (listItems.length === 0) return;
    if (listType === 'ol') {
      blocks.push(
        <ol key={`list-${blocks.length}`} className="ml-4 list-decimal space-y-1">
          {listItems.map((item, idx) => (
            <li key={idx}>{renderInline(item)}</li>
          ))}
        </ol>
      );
    } else {
      blocks.push(
        <ul key={`list-${blocks.length}`} className="ml-4 list-disc space-y-1">
          {listItems.map((item, idx) => (
            <li key={idx}>{renderInline(item)}</li>
          ))}
        </ul>
      );
    }
    listItems = [];
    listType = null;
  };

  for (let i = 0; i < lines.length; i += 1) {
    const raw = lines[i].trim();
    if (!raw) {
      flushList();
      continue;
    }

    const headingMatch = raw.match(/^#{1,6}\s+(.*)$/);
    if (headingMatch) {
      flushList();
      blocks.push(
        <p key={`h-${i}`} className="pt-1 font-semibold text-slate-900">
          {renderInline(headingMatch[1].replace(/\*\*/g, ''))}
        </p>
      );
      continue;
    }

    const bulletMatch = raw.match(/^[-*•]\s+(.*)$/);
    if (bulletMatch) {
      if (listType && listType !== 'ul') flushList();
      listType = 'ul';
      listItems.push(bulletMatch[1]);
      continue;
    }

    const numMatch = raw.match(/^\d+[.)]\s+(.*)$/);
    if (numMatch) {
      if (listType && listType !== 'ol') flushList();
      listType = 'ol';
      listItems.push(numMatch[1]);
      continue;
    }

    flushList();
    blocks.push(<p key={`p-${i}`}>{renderInline(raw)}</p>);
  }

  flushList();

  return <div className="space-y-2">{blocks}</div>;
}

export default function AiChatTab({
  messages,
  isLoading,
  disabled,
  hasContext,
  onSend,
  onClear,
}) {
  const [input, setInput] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    const text = input.trim();
    if (!text) return;
    setInput('');
    await onSend(text);
  };

  return (
    <section className="flex flex-col rounded-xl border border-slate-200 bg-white shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-5 py-3.5">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">Project-Aware AI Chat</h3>
          <p className="text-xs text-slate-500">
            {hasContext
              ? 'Grounded in your selected project or workspace data.'
              : 'Select a project or workspace above for context-aware answers.'}
          </p>
        </div>
        {messages.length > 0 && (
          <button
            type="button"
            onClick={onClear}
            className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50"
          >
            Clear Conversation
          </button>
        )}
      </div>

      <div className="max-h-[420px] min-h-[260px] flex-1 space-y-4 overflow-y-auto p-5">
        {messages.length === 0 ? (
          <div className="space-y-4 py-6 text-center">
            <div>
              <p className="text-sm font-semibold text-slate-800">Ask BriefReady AI Assistant</p>
              <p className="mt-0.5 text-xs text-slate-500">
                Choose a suggested prompt or ask any question about your work.
              </p>
            </div>
            <div className="mx-auto flex max-w-xl flex-wrap justify-center gap-2">
              {SUGGESTED_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  disabled={disabled || isLoading}
                  onClick={() => onSend(prompt)}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700 disabled:opacity-50"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg, idx) => {
            const isUser = msg.role === 'user';
            return (
              <div key={idx} className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}>
                <div
                  className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                    isUser
                      ? 'bg-indigo-600 text-white'
                      : 'border border-slate-200 bg-slate-50 text-slate-800'
                  }`}
                >
                  {isUser ? (
                    <div className="whitespace-pre-line">{msg.content}</div>
                  ) : (
                    <FormattedMessage content={msg.content} />
                  )}
                </div>
                <span className="mt-1 px-1 text-[11px] text-slate-400">
                  {isUser ? 'You' : `Groq${msg.model ? ` (${msg.model})` : ''}`}
                </span>
              </div>
            );
          })
        )}

        {isLoading && (
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span className="h-2 w-2 animate-pulse rounded-full bg-indigo-500" />
            Generating response with Groq...
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} className="flex gap-2 border-t border-slate-200 p-3">
        <input
          type="text"
          value={input}
          disabled={disabled || isLoading}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about requirements, risks, next steps, or proposals..."
          className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100 disabled:opacity-60"
        />
        <button
          type="submit"
          disabled={disabled || isLoading || !input.trim()}
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
        >
          Send
        </button>
      </form>
    </section>
  );
}
