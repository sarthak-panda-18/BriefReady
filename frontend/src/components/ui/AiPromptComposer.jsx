import { useEffect, useRef, useState } from 'react';

const WAVE_BAR_COUNT = 26;
const ASCII_CHARS = '01@#%&*+=/<>~$';

function makeAsciiPyramid() {
  const widths = [12, 24, 38, 52];
  return widths.map((w, rowIdx) => {
    let line = '';
    for (let i = 0; i < w; i++) {
      const density = 0.45 + rowIdx * 0.14;
      line += Math.random() < density ? ASCII_CHARS[Math.floor(Math.random() * ASCII_CHARS.length)] : ' ';
    }
    return line;
  });
}

function formatTimer(seconds) {
  const mins = String(Math.floor(seconds / 60)).padStart(2, '0');
  const secs = String(seconds % 60).padStart(2, '0');
  return `${mins}:${secs}`;
}

/**
 * Animated AI Composer combining:
 * 1) Continuously orbiting aurora glow border
 * 2) Rotating mic -> stop button with live timer & equalizer bars
 * 3) Subtle ASCII glyph stream wave while listening
 * 4) Circular send button & clean bottom metadata chips
 */
export default function AiPromptComposer({
  value,
  onChange,
  onSubmit,
  disabled = false,
  isLoading = false,
  placeholder = 'Ask anything about your brief...',
  submitLabel = 'Send',
  rows = 2,
  maxLength,
  badgeLeft = 'Groq AI',
  badgeRight = '120B',
  footerHint,
}) {
  const [listening, setListening] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [asciiLines, setAsciiLines] = useState(['', '', '', '']);
  const recognitionRef = useRef(null);
  const timerRef = useRef(null);
  const asciiRef = useRef(null);

  useEffect(() => {
    if (!listening) {
      setElapsed(0);
      if (timerRef.current) clearInterval(timerRef.current);
      if (asciiRef.current) clearInterval(asciiRef.current);
      return;
    }

    timerRef.current = setInterval(() => {
      setElapsed((s) => s + 1);
    }, 1000);

    asciiRef.current = setInterval(() => {
      setAsciiLines(makeAsciiPyramid());
    }, 95);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (asciiRef.current) clearInterval(asciiRef.current);
    };
  }, [listening]);

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
    };
  }, []);

  function toggleVoice() {
    if (disabled || isLoading) return;

    if (listening) {
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
      setListening(false);
      return;
    }

    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      // Visual demo fallback when browser lacks Web Speech API
      setListening(true);
      return;
    }

    try {
      const rec = new SpeechRec();
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang = 'en-US';
      const baseText = value ? `${value.trim()} ` : '';

      rec.onresult = (event) => {
        let transcript = '';
        for (let i = 0; i < event.results.length; i++) {
          transcript += event.results[i][0].transcript;
        }
        onChange(baseText + transcript);
      };

      rec.onerror = () => setListening(false);
      rec.onend = () => setListening(false);

      recognitionRef.current = rec;
      rec.start();
      setListening(true);
    } catch {
      setListening(true);
    }
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey && rows <= 2) {
      e.preventDefault();
      if (!disabled && !isLoading && value.trim()) {
        onSubmit(e);
      }
    }
  }

  return (
    <form
      className={`br-composer-shell ${listening ? 'is-listening' : ''} ${isLoading ? 'is-loading' : ''}`}
      onSubmit={(e) => {
        e.preventDefault();
        if (listening) toggleVoice();
        if (!disabled && !isLoading && value.trim()) onSubmit(e);
      }}
    >
      <div className="br-composer-aurora" aria-hidden="true" />

      <div className="br-composer-inner">
        <div className="br-composer-inner-glow" aria-hidden="true" />
        {listening && (
          <div className="br-listen-header">
            <span className="br-listen-status">
              <span className="br-listen-dot" aria-hidden="true" />
              Listening...
            </span>
            <span className="br-listen-timer">{formatTimer(elapsed)}</span>
          </div>
        )}

        <textarea
          className="br-composer-input"
          rows={rows}
          maxLength={maxLength}
          value={value}
          disabled={disabled || isLoading}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={listening ? 'Speak now — your words appear here...' : placeholder}
          aria-label={placeholder}
        />

        {listening && (
          <div className="br-listen-visuals" aria-hidden="true">
            <div className="br-wave-bars">
              {Array.from({ length: WAVE_BAR_COUNT }).map((_, i) => (
                <span
                  key={i}
                  className="br-wave-bar"
                  style={{ animationDelay: `${(i % 9) * 0.08}s` }}
                />
              ))}
            </div>
            <div className="br-ascii-stream">
              {asciiLines.map((line, i) => (
                <span key={i} className={`br-ascii-row br-ascii-row-${i}`}>
                  {line}
                </span>
              ))}
            </div>
          </div>
        )}

        <div className="br-composer-toolbar">
          <div className="br-composer-chips">
            <span className="br-composer-chip">{badgeLeft}</span>
            <span className="br-composer-chip br-composer-chip-muted">{badgeRight}</span>
            {footerHint && <span className="br-composer-hint">{footerHint}</span>}
          </div>

          <div className="br-composer-actions">
            <button
              type="button"
              onClick={toggleVoice}
              disabled={disabled || isLoading}
              className={`br-mic-btn ${listening ? 'is-recording' : ''}`}
              aria-label={listening ? 'Stop voice input' : 'Start voice input'}
              title={listening ? 'Stop listening' : 'Click to speak'}
            >
              {listening ? (
                <span className="br-stop-square" aria-hidden="true" />
              ) : (
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
                  <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                  <line x1="12" x2="12" y1="19" y2="22" />
                </svg>
              )}
            </button>

            <button
              type="submit"
              disabled={disabled || isLoading || !value.trim()}
              className="br-send-circle"
              aria-label={submitLabel}
              title={submitLabel}
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="m12 19 0-14" />
                <path d="m6 11 6-6 6 6" />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}
