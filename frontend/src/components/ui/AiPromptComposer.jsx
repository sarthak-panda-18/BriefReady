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

function pickSupportedMimeType() {
  if (typeof MediaRecorder === 'undefined') return '';
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/ogg;codecs=opus',
    'audio/ogg',
  ];
  for (const mime of candidates) {
    if (MediaRecorder.isTypeSupported?.(mime)) return mime;
  }
  return '';
}

/**
 * Animated AI Composer with universal cross-browser voice input:
 * Uses MediaRecorder + Groq Whisper backend (/api/transcribe) so voice works
 * identically in Brave, Chrome, Edge, Firefox, Safari, and Arc.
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
  const [transcribing, setTranscribing] = useState(false);
  const [voiceError, setVoiceError] = useState('');
  const [elapsed, setElapsed] = useState(0);
  const [asciiLines, setAsciiLines] = useState(['', '', '', '']);

  const mediaRecorderRef = useRef(null);
  const streamRef = useRef(null);
  const chunksRef = useRef([]);
  const timerRef = useRef(null);
  const asciiRef = useRef(null);
  const baseTextRef = useRef('');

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
        if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
          mediaRecorderRef.current.stop();
        }
      } catch {
        // ignore
      }
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  async function transcribeBlob(blob, mimeType) {
    setTranscribing(true);
    setVoiceError('');
    try {
      const res = await fetch('/api/transcribe', {
        method: 'POST',
        headers: {
          'Content-Type': mimeType || blob.type || 'audio/webm',
        },
        credentials: 'include',
        body: blob,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Could not transcribe audio.');
      }
      const spoken = String(data.text || '').trim();
      if (spoken) {
        const prefix = baseTextRef.current ? `${baseTextRef.current.trim()} ` : '';
        onChange(prefix + spoken);
      } else {
        setVoiceError('No speech detected. Try speaking a bit closer to the mic.');
      }
    } catch (err) {
      setVoiceError(err instanceof Error ? err.message : 'Transcription failed.');
    } finally {
      setTranscribing(false);
    }
  }

  async function toggleVoice() {
    if (disabled || isLoading || transcribing) return;
    setVoiceError('');

    if (listening) {
      try {
        if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
          mediaRecorderRef.current.stop();
        }
      } catch {
        // ignore
      }
      setListening(false);
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setVoiceError('Microphone recording is not supported in this browser.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];
      baseTextRef.current = value || '';

      const mimeType = pickSupportedMimeType();
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
        const actualMime = recorder.mimeType || mimeType || 'audio/webm';
        const blob = new Blob(chunksRef.current, { type: actualMime });
        chunksRef.current = [];
        if (blob.size >= 100) {
          transcribeBlob(blob, actualMime);
        } else {
          setVoiceError('Recording was too short. Try again.');
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setListening(true);
    } catch (err) {
      const name = err?.name || '';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        setVoiceError('Microphone access blocked. Allow mic permission in your browser settings.');
      } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
        setVoiceError('No microphone detected on this device.');
      } else {
        setVoiceError('Could not access microphone.');
      }
      setListening(false);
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
      className={`br-composer-shell ${listening ? 'is-listening' : ''} ${isLoading || transcribing ? 'is-loading' : ''}`}
      onSubmit={(e) => {
        e.preventDefault();
        if (listening) toggleVoice();
        if (!disabled && !isLoading && !transcribing && value.trim()) onSubmit(e);
      }}
    >
      <div className="br-composer-aurora" aria-hidden="true" />

      <div className="br-composer-inner">
        <div className="br-composer-inner-glow" aria-hidden="true" />
        {(listening || transcribing) && (
          <div className="br-listen-header">
            <span className="br-listen-status">
              <span className="br-listen-dot" aria-hidden="true" />
              {transcribing ? 'Transcribing...' : 'Listening... Click stop when done'}
            </span>
            {listening && <span className="br-listen-timer">{formatTimer(elapsed)}</span>}
          </div>
        )}

        <textarea
          className="br-composer-input"
          rows={rows}
          maxLength={maxLength}
          value={value}
          disabled={disabled || isLoading || transcribing}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={
            listening
              ? 'Speak now, then click stop...'
              : transcribing
              ? 'Converting speech to text...'
              : placeholder
          }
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

        {voiceError && (
          <p
            role="alert"
            style={{
              margin: '0 0 0.5rem',
              fontSize: '0.78rem',
              color: 'var(--danger)',
              padding: '0 0.25rem',
            }}
          >
            {voiceError}
          </p>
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
              disabled={disabled || isLoading || transcribing}
              className={`br-mic-btn ${listening ? 'is-recording' : ''}`}
              aria-label={listening ? 'Stop voice input' : 'Start voice input'}
              title={listening ? 'Stop & transcribe' : 'Click to speak'}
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
              disabled={disabled || isLoading || transcribing || !value.trim()}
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
