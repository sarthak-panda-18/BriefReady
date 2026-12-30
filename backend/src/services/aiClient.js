const PLACEHOLDER_KEYS = new Set([
  '',
  'your_actual_api_key',
  'your_gemini_api_key',
  'your_api_key',
  'replace_me',
]);

const DEFAULT_MODELS = {
  gemini: 'gemini-2.5-flash',
  openai: 'gpt-4o-mini',
  groq: 'openai/gpt-oss-120b',
  openrouter: 'google/gemini-2.0-flash-001',
  anthropic: 'claude-3-5-haiku-latest',
  'openai-compatible': 'gpt-4o-mini',
};

const OPENAI_COMPAT_URLS = {
  openai: 'https://api.openai.com/v1/chat/completions',
  groq: 'https://api.groq.com/openai/v1/chat/completions',
  openrouter: 'https://openrouter.ai/api/v1/chat/completions',
};

function cleanKey(val) {
  const key = String(val || '').trim();
  if (!key || PLACEHOLDER_KEYS.has(key.toLowerCase())) return '';
  return key;
}

function detectProviderFromKey(apiKey) {
  if (apiKey.startsWith('gsk_')) return 'groq';
  if (apiKey.startsWith('sk-or-')) return 'openrouter';
  if (apiKey.startsWith('sk-ant-')) return 'anthropic';
  if (apiKey.startsWith('sk-')) return 'openai';
  if (apiKey.startsWith('AIza')) return 'gemini';
  return 'groq';
}

export function resolveAiConfig() {
  const baseUrlOverride = String(process.env.AI_BASE_URL || '').trim().replace(/\/$/, '');
  const providerOverride = String(process.env.AI_PROVIDER || '').trim().toLowerCase();

  const apiKey =
    cleanKey(process.env.GROQ_API_KEY) ||
    cleanKey(process.env.AI_API_KEY) ||
    cleanKey(process.env.OPENAI_API_KEY) ||
    cleanKey(process.env.OPENROUTER_API_KEY) ||
    cleanKey(process.env.ANTHROPIC_API_KEY) ||
    cleanKey(process.env.GEMINI_API_KEY);

  let provider = providerOverride;
  if (!provider) {
    if (baseUrlOverride) {
      provider = 'openai-compatible';
    } else if (cleanKey(process.env.GROQ_API_KEY)) {
      provider = 'groq';
    } else if (cleanKey(process.env.OPENROUTER_API_KEY)) {
      provider = 'openrouter';
    } else if (cleanKey(process.env.ANTHROPIC_API_KEY)) {
      provider = 'anthropic';
    } else if (cleanKey(process.env.OPENAI_API_KEY)) {
      provider = 'openai';
    } else if (apiKey) {
      provider = detectProviderFromKey(apiKey);
    } else {
      provider = 'groq';
    }
  }

  const explicitAiModel = String(process.env.AI_MODEL || '').trim();
  const groqModel = String(process.env.GROQ_MODEL || '').trim();
  const geminiModel = String(process.env.GEMINI_MODEL || '').trim();

  // Pick a compatible model for the detected provider
  let model = explicitAiModel;
  if (!model) {
    if (provider === 'groq') {
      model = groqModel || DEFAULT_MODELS.groq;
    } else if (provider === 'gemini') {
      model = geminiModel || DEFAULT_MODELS.gemini;
    } else {
      model = DEFAULT_MODELS[provider] || DEFAULT_MODELS.groq;
    }
  }

  const endpoint =
    provider === 'openai-compatible'
      ? `${baseUrlOverride}/chat/completions`
      : OPENAI_COMPAT_URLS[provider] || '';

  return {
    configured: Boolean(apiKey),
    provider,
    apiKey,
    model,
    endpoint,
  };
}

export function isAiConfigured() {
  return resolveAiConfig().configured;
}

export function getAiStatus() {
  const cfg = resolveAiConfig();
  return {
    configured: cfg.configured,
    provider: cfg.provider,
    model: cfg.model,
  };
}

function createHttpError(message, status = 502) {
  const err = new Error(message);
  err.status = status;
  err.statusCode = status;
  return err;
}

export function stripJsonFences(rawText) {
  return String(rawText || '')
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
}

/**
 * Unified text/JSON generation across Gemini, OpenAI, Groq, OpenRouter,
 * Anthropic, and any custom OpenAI-compatible endpoint.
 */
export async function callUniversalAI({
  systemInstruction = '',
  userText = '',
  temperature = 0,
  jsonMode = false,
  responseSchema = null,
  timeoutMs = 15000,
}) {
  const cfg = resolveAiConfig();
  if (!cfg.configured) {
    throw createHttpError('AI API key is not configured.', 503);
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    if (cfg.provider === 'gemini') {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        cfg.model
      )}:generateContent`;

      const generationConfig = { temperature };
      if (jsonMode) {
        generationConfig.responseMimeType = 'application/json';
        if (responseSchema) {
          generationConfig.responseSchema = responseSchema;
        }
      }

      const body = {
        contents: [{ role: 'user', parts: [{ text: String(userText) }] }],
        generationConfig,
      };
      if (systemInstruction) {
        body.systemInstruction = { parts: [{ text: systemInstruction }] };
      }

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': cfg.apiKey,
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      });

      if (!response.ok) {
        throw createHttpError(
          `Gemini API returned HTTP ${response.status}.`,
          response.status
        );
      }

      const data = await response.json();
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (typeof text !== 'string' || !text.trim()) {
        throw createHttpError('Gemini API returned an empty response.', 502);
      }
      return { text: text.trim(), model: cfg.model, provider: cfg.provider };
    }

    if (cfg.provider === 'anthropic') {
      const effectiveSystem = jsonMode
        ? `${systemInstruction}\n\nRespond ONLY with valid raw JSON (no markdown fences, no commentary).`.trim()
        : systemInstruction;

      const body = {
        model: cfg.model,
        max_tokens: 2048,
        temperature,
        messages: [{ role: 'user', content: String(userText) }],
      };
      if (effectiveSystem) {
        body.system = effectiveSystem;
      }

      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': cfg.apiKey,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      });

      if (!response.ok) {
        throw createHttpError(
          `Anthropic API returned HTTP ${response.status}.`,
          response.status
        );
      }

      const data = await response.json();
      const text = data?.content?.[0]?.text;
      if (typeof text !== 'string' || !text.trim()) {
        throw createHttpError('Anthropic API returned an empty response.', 502);
      }
      return { text: text.trim(), model: cfg.model, provider: cfg.provider };
    }

    // OpenAI, Groq, OpenRouter, or custom OpenAI-compatible endpoint
    const effectiveSystem = jsonMode
      ? `${systemInstruction}\n\nRespond ONLY with valid raw JSON (no markdown fences, no commentary).`.trim()
      : systemInstruction;

    const messages = [];
    if (effectiveSystem) {
      messages.push({ role: 'system', content: effectiveSystem });
    }
    messages.push({ role: 'user', content: String(userText) });

    const body = {
      model: cfg.model,
      temperature,
      messages,
    };
    if (jsonMode) {
      body.response_format = { type: 'json_object' };
    }

    const response = await fetch(cfg.endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${cfg.apiKey}`,
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    if (!response.ok) {
      throw createHttpError(
        `${cfg.provider} API returned HTTP ${response.status}.`,
        response.status
      );
    }

    const data = await response.json();
    const text = data?.choices?.[0]?.message?.content;
    if (typeof text !== 'string' || !text.trim()) {
      throw createHttpError(`${cfg.provider} API returned an empty response.`, 502);
    }
    return { text: text.trim(), model: cfg.model, provider: cfg.provider };
  } finally {
    clearTimeout(timeoutId);
  }
}
