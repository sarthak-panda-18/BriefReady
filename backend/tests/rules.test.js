import { describe, expect, it } from 'vitest';
import {
  applyRules,
  extractFallbackPoints,
  findVagueWord,
  isNegationStatement,
} from '../src/services/rules.js';
import { REQUIRED_SLOTS } from '../src/constants/slots.js';

describe('findVagueWord', () => {
  it('detects vague words regardless of case', () => {
    expect(findVagueWord('I want a MODERN website')).toBe('modern');
    expect(findVagueWord('Launch ASAP please')).toBe('asap');
    expect(findVagueWord('Maybe add a blog later')).toBe('maybe');
  });

  it('returns null when no vague word is present', () => {
    expect(findVagueWord('Launch by 15 January 2027')).toBeNull();
    expect(findVagueWord('No login needed')).toBeNull();
  });
});

describe('isNegationStatement', () => {
  it('detects explicit negations', () => {
    expect(isNegationStatement('no login needed')).toBe(true);
    expect(isNegationStatement("don't need a blog")).toBe(true);
    expect(isNegationStatement('without online payments')).toBe(true);
  });

  it('returns false for regular statements', () => {
    expect(isNegationStatement('Need a contact form')).toBe(false);
  });
});

describe('applyRules', () => {
  it('downgrades confirmed points with vague words to unclear', () => {
    const result = applyRules([
      {
        slot: 'design',
        label: 'Design & Style',
        status: 'confirmed',
        quote: 'a modern look',
        start: 0,
        end: 13,
      },
    ]);

    const design = result.find((p) => p.slot === 'design');
    expect(design.status).toBe('unclear');
    expect(design.question).toContain('modern');
    expect(design.reason).toContain('modern');
  });

  it('keeps negation statements confirmed when there are no vague words', () => {
    const result = applyRules([
      {
        slot: 'features',
        label: 'Features & Functionality',
        status: 'unclear',
        quote: 'no login needed',
        start: 0,
        end: 15,
      },
    ]);

    const features = result.find((p) => p.slot === 'features');
    expect(features.status).toBe('confirmed');
    expect(features.question).toBe('');
  });

  it('adds missing points for every uncovered required slot', () => {
    const result = applyRules([]);
    const slots = result.map((p) => p.slot);

    expect(result).toHaveLength(REQUIRED_SLOTS.length);
    for (const slot of REQUIRED_SLOTS) {
      expect(slots).toContain(slot);
      const point = result.find((p) => p.slot === slot);
      expect(point.status).toBe('missing');
      expect(point.start).toBeNull();
      expect(point.end).toBeNull();
      expect(point.quote).toBe('');
      expect(point.history).toEqual([]);
    }
  });
});

describe('extractFallbackPoints', () => {
  it('returns no invented points for a bare request like burger website', () => {
    const fallback = extractFallbackPoints('Mate, develop me a burger website!');
    expect(fallback).toEqual([]);

    const finalPoints = applyRules(fallback);
    expect(finalPoints.every((p) => p.status === 'missing')).toBe(true);
  });

  it('extracts clear deadline, budget, and negation statements in fallback mode', () => {
    const text = 'No login needed. Budget is $1500. Need it asap.';
    const fallback = extractFallbackPoints(text);
    const slots = fallback.map((p) => p.slot);

    expect(slots).toContain('features');
    expect(slots).toContain('budget');
    expect(slots).toContain('deadline');
  });
});
