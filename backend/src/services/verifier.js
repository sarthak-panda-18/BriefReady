function normalizeChar(char) {
  if (char === '\u201C' || char === '\u201D' || char === '\u201E' || char === '\u201F') {
    return '"';
  }
  if (char === '\u2018' || char === '\u2019' || char === '\u201A' || char === '\u201B') {
    return "'";
  }
  if (/\s/.test(char)) {
    return ' ';
  }
  return char.toLowerCase();
}

function buildNormalizedText(text) {
  const chars = [];
  const startMap = [];
  const endMap = [];

  for (let i = 0; i < text.length; i += 1) {
    const normalized = normalizeChar(text[i]);

    if (normalized === ' ') {
      // Collapse consecutive whitespace into a single space while tracking full span.
      if (chars.length > 0 && chars[chars.length - 1] === ' ') {
        endMap[endMap.length - 1] = i + 1;
      } else {
        chars.push(' ');
        startMap.push(i);
        endMap.push(i + 1);
      }
    } else {
      chars.push(normalized);
      startMap.push(i);
      endMap.push(i + 1);
    }
  }

  return {
    normalized: chars.join(''),
    startMap,
    endMap,
  };
}

function normalizeQuote(quote) {
  return buildNormalizedText(quote.trim()).normalized;
}

/**
 * Finds quote inside originalText ignoring case, spacing runs, and quote-mark style.
 * Returns { start, end, quote } pointing into originalText, or null if not found.
 */
export function findQuotePosition(originalText, quote) {
  if (typeof originalText !== 'string' || typeof quote !== 'string') {
    return null;
  }

  const trimmedQuote = quote.trim();
  if (!trimmedQuote) {
    return null;
  }

  const normQuote = normalizeQuote(trimmedQuote);
  if (!normQuote) {
    return null;
  }

  const { normalized, startMap, endMap } = buildNormalizedText(originalText);
  const matchIndex = normalized.indexOf(normQuote);

  if (matchIndex === -1) {
    return null;
  }

  const start = startMap[matchIndex];
  const end = endMap[matchIndex + normQuote.length - 1];

  return {
    start,
    end,
    quote: originalText.slice(start, end),
  };
}

/**
 * Keeps only points whose quote exists in originalText and attaches exact
 * start/end indices and the verbatim quote from originalText.
 */
export function verifyPoints(points, originalText) {
  if (!Array.isArray(points)) {
    return [];
  }

  const verified = [];

  for (const point of points) {
    if (!point || point.status === 'missing') {
      continue;
    }

    const match = findQuotePosition(originalText, point.quote);
    if (!match) {
      continue;
    }

    verified.push({
      ...point,
      quote: match.quote,
      start: match.start,
      end: match.end,
    });
  }

  return verified;
}
