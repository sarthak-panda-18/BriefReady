import { Router } from 'express';
import express from 'express';
import { createRateLimiter } from '../middleware/rateLimit.js';

const router = Router();
const transcribeRateLimit = createRateLimiter({ windowMs: 60 * 1000, max: 20 });

function extensionForMime(mime = '') {
  const m = String(mime).toLowerCase();
  if (m.includes('mp4') || m.includes('m4a')) return 'm4a';
  if (m.includes('ogg')) return 'ogg';
  if (m.includes('wav')) return 'wav';
  if (m.includes('mpeg') || m.includes('mp3')) return 'mp3';
  if (m.includes('flac')) return 'flac';
  return 'webm';
}

router.post(
  '/',
  transcribeRateLimit,
  express.raw({ type: ['audio/*', 'video/webm', 'application/octet-stream'], limit: '10mb' }),
  async (req, res) => {
    const apiKey = String(process.env.GROQ_API_KEY || '').trim();
    if (!apiKey) {
      return res.status(503).json({
        ok: false,
        error: 'Voice transcription is not configured on the server.',
      });
    }

    const buffer = req.body;
    if (!Buffer.isBuffer(buffer) || buffer.length < 100) {
      return res.status(400).json({
        ok: false,
        error: 'No audio recorded. Please speak for a moment and try again.',
      });
    }

    const rawMime = String(req.headers['content-type'] || 'audio/webm').split(';')[0].trim();
    const ext = extensionForMime(rawMime);

    try {
      const form = new FormData();
      form.append('file', new Blob([buffer], { type: rawMime }), `speech.${ext}`);
      form.append('model', 'whisper-large-v3-turbo');
      form.append('response_format', 'json');

      const response = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
        },
        body: form,
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        console.warn('Groq Whisper transcription failed:', data);
        return res.status(502).json({
          ok: false,
          error: data?.error?.message || 'Could not transcribe audio.',
        });
      }

      return res.json({
        ok: true,
        text: String(data?.text || '').trim(),
      });
    } catch (err) {
      console.warn('Transcription error:', err.message);
      return res.status(500).json({
        ok: false,
        error: 'Failed to transcribe audio.',
      });
    }
  }
);

export default router;
