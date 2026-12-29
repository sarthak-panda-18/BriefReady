import { describe, expect, it } from 'vitest';
import { findQuotePosition, verifyPoints } from '../src/services/verifier.js';

describe('findQuotePosition', () => {
  it('finds an exact substring and returns original positions', () => {
    const text = 'We need a menu page and online ordering.';
    const match = findQuotePosition(text, 'menu page');

    expect(match).not.toBeNull();
    expect(match.start).toBe(10);
    expect(match.end).toBe(19);
    expect(text.slice(match.start, match.end)).toBe('menu page');
  });

  it('ignores differences in letter case', () => {
    const text = 'Need a Burger Website by Friday.';
    const match = findQuotePosition(text, 'burger website');

    expect(match).not.toBeNull();
    expect(match.quote).toBe('Burger Website');
  });

  it('ignores extra spacing and line breaks', () => {
    const text = 'We want\n  online   ordering\tsoon.';
    const match = findQuotePosition(text, 'online ordering soon');

    expect(match).not.toBeNull();
    expect(text.slice(match.start, match.end)).toBe('online   ordering\tsoon');
  });

  it('ignores straight vs curly quote marks', () => {
    const text = 'Client said \u201Cno login needed\u201D for phase one.';
    const match = findQuotePosition(text, '"no login needed"');

    expect(match).not.toBeNull();
    expect(match.quote).toBe('\u201Cno login needed\u201D');
  });

  it('returns null when the quote does not exist in the message', () => {
    const text = 'Mate, develop me a burger website!';
    expect(findQuotePosition(text, 'budget is $5000')).toBeNull();
  });
});

describe('verifyPoints', () => {
  it('drops points whose quote cannot be found and attaches start/end for valid ones', () => {
    const text = 'Build a menu page. No login needed.';
    const points = [
      { slot: 'pages', status: 'confirmed', quote: 'menu page' },
      { slot: 'budget', status: 'confirmed', quote: '$2,000 budget' },
      { slot: 'features', status: 'confirmed', quote: 'no login needed' },
    ];

    const verified = verifyPoints(points, text);

    expect(verified).toHaveLength(2);
    expect(verified[0].quote).toBe('menu page');
    expect(text.slice(verified[0].start, verified[0].end)).toBe('menu page');
    expect(verified[1].quote).toBe('No login needed');
  });
});
