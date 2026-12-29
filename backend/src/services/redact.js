const EMAIL_REGEX = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;

// Matches common international and local phone formats (at least 7 digits total).
const PHONE_REGEX = /(?<!\w)(?:\+?\d[\d\s().-]{6,}\d)(?!\w)/g;

function maskWithX(match) {
  return 'x'.repeat(match.length);
}

/**
 * Replaces emails and phone numbers with the same number of "x" characters
 * so character positions stay aligned with the original message.
 */
export function redactPII(text) {
  if (typeof text !== 'string') {
    return '';
  }

  return text
    .replace(EMAIL_REGEX, maskWithX)
    .replace(PHONE_REGEX, (match) => {
      const digitCount = (match.match(/\d/g) || []).length;
      if (digitCount < 7) {
        return match;
      }
      return maskWithX(match);
    });
}
