import { describe, expect, it } from 'vitest';
import { rankPoints, scorePoint } from '../src/services/ranker.js';

describe('scorePoint', () => {
  it('adds slot weight plus 2 for missing, 1 for unclear, 0 for confirmed', () => {
    expect(scorePoint({ slot: 'pages', status: 'missing' })).toBe(7); // 5 + 2
    expect(scorePoint({ slot: 'features', status: 'unclear' })).toBe(6); // 5 + 1
    expect(scorePoint({ slot: 'deadline', status: 'confirmed' })).toBe(4); // 4 + 0
    expect(scorePoint({ slot: 'done', status: 'missing' })).toBe(6); // 4 + 2
    expect(scorePoint({ slot: 'content', status: 'missing' })).toBe(5); // 3 + 2
    expect(scorePoint({ slot: 'responsibilities', status: 'unclear' })).toBe(4); // 3 + 1
    expect(scorePoint({ slot: 'budget', status: 'confirmed' })).toBe(3); // 3 + 0
    expect(scorePoint({ slot: 'design', status: 'missing' })).toBe(4); // 2 + 2
    expect(scorePoint({ slot: 'other', status: 'confirmed' })).toBe(1); // 1 + 0
  });
});

describe('rankPoints', () => {
  it('sorts points descending by computed score and attaches score field', () => {
    const ranked = rankPoints([
      { id: '1', slot: 'design', status: 'confirmed' }, // 2
      { id: '2', slot: 'pages', status: 'missing' }, // 7
      { id: '3', slot: 'budget', status: 'unclear' }, // 4
    ]);

    expect(ranked.map((p) => p.id)).toEqual(['2', '3', '1']);
    expect(ranked.map((p) => p.score)).toEqual([7, 4, 2]);
  });
});
