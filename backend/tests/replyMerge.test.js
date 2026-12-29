import { describe, expect, it } from 'vitest';
import { mergeReplyUpdates } from '../src/services/replyMerge.js';

function basePoints() {
  return [
    {
      id: 'pages_1',
      slot: 'pages',
      label: 'Pages & Structure',
      status: 'missing',
      quote: '',
      start: null,
      end: null,
      question: 'Which pages do you need?',
      reason: 'Not mentioned in the message.',
      priority: 'high',
      source: 'request',
      history: [],
    },
    {
      id: 'features_1',
      slot: 'features',
      label: 'Features & Functionality',
      status: 'missing',
      quote: '',
      start: null,
      end: null,
      question: 'What features do you need?',
      reason: 'Not mentioned in the message.',
      priority: 'high',
      source: 'request',
      history: [],
    },
    {
      id: 'features_confirmed',
      slot: 'features',
      label: 'Authentication',
      status: 'confirmed',
      quote: 'No login needed',
      start: 0,
      end: 15,
      question: '',
      reason: 'Explicitly excluded by the client.',
      priority: 'high',
      source: 'request',
      history: [],
    },
  ];
}

describe('mergeReplyUpdates', () => {
  it('updates a missing point, saves old status in history, and adds open payment method question', () => {
    const reply = 'I need Home, About, Payment and Login';
    const updates = [
      {
        targetPointId: 'pages_1',
        slot: 'pages',
        label: 'Pages & Structure',
        status: 'confirmed',
        quote: 'Home, About',
        start: 7,
        end: 18,
        question: '',
        reason: '',
        priority: 'high',
        contradicts: false,
      },
      {
        targetPointId: 'features_1',
        slot: 'features',
        label: 'Payment',
        status: 'confirmed',
        quote: 'Payment',
        start: 20,
        end: 27,
        question: '',
        reason: '',
        priority: 'high',
        contradicts: false,
      },
    ];

    const result = mergeReplyUpdates(basePoints(), updates, reply);

    const pages = result.find((p) => p.id === 'pages_1');
    expect(pages.status).toBe('confirmed');
    expect(pages.source).toBe('reply');
    expect(pages.history).toHaveLength(1);
    expect(pages.history[0].status).toBe('missing');

    const paymentMethod = result.find(
      (p) => p.label === 'Payment Method' && p.status === 'unclear'
    );
    expect(paymentMethod).toBeDefined();
    expect(paymentMethod.question).toMatch(/payment method/i);
  });

  it('flags contradiction against a confirmed point without overwriting it', () => {
    const reply = 'Actually we need Login';
    const updates = [
      {
        targetPointId: 'features_confirmed',
        slot: 'features',
        label: 'Authentication',
        status: 'confirmed',
        quote: 'we need Login',
        start: 9,
        end: 22,
        question: '',
        reason: 'Contradicts earlier statement.',
        priority: 'high',
        contradicts: true,
      },
    ];

    const result = mergeReplyUpdates(basePoints(), updates, reply);
    const existing = result.find((p) => p.id === 'features_confirmed');

    expect(existing.status).toBe('confirmed');
    expect(existing.quote).toBe('No login needed');
    expect(existing.source).toBe('request');
    expect(existing.conflict).toBeDefined();
    expect(existing.conflict.quote).toBe('we need Login');
    expect(existing.history[0].event).toBe('conflict_flagged');
  });
});
