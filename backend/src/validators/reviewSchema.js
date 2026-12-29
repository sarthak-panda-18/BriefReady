import { z } from 'zod';
import { ALL_SLOTS, PRIORITIES, SOURCES, STATUSES } from '../constants/slots.js';

export const MAX_TEXT_LENGTH = 3000;

export const pointSchema = z.object({
  id: z.string().min(1),
  slot: z.enum(ALL_SLOTS),
  label: z.string().min(1),
  status: z.enum(STATUSES),
  quote: z.string(),
  start: z.number().int().nonnegative().nullable(),
  end: z.number().int().nonnegative().nullable(),
  question: z.string(),
  reason: z.string(),
  priority: z.enum(PRIORITIES),
  source: z.enum(SOURCES),
  history: z.array(z.any()).default([]),
  score: z.number().optional(),
  conflict: z.any().optional(),
});

export const reviewModeSchema = z.object({
  mode: z.literal('review'),
  text: z
    .string()
    .trim()
    .min(1, 'Message text is required.')
    .max(MAX_TEXT_LENGTH, `Message text must be ${MAX_TEXT_LENGTH} characters or fewer.`),
});

export const replyModeSchema = z.object({
  mode: z.literal('reply'),
  originalText: z
    .string()
    .max(MAX_TEXT_LENGTH, `Original text must be ${MAX_TEXT_LENGTH} characters or fewer.`),
  points: z.array(pointSchema).min(1, 'Existing points are required.'),
  reply: z
    .string()
    .trim()
    .min(1, 'Reply text is required.')
    .max(MAX_TEXT_LENGTH, `Reply text must be ${MAX_TEXT_LENGTH} characters or fewer.`),
});

export const reviewRequestSchema = z.discriminatedUnion('mode', [
  reviewModeSchema,
  replyModeSchema,
]);

export const aiPointSchema = z.object({
  slot: z.enum(ALL_SLOTS),
  label: z.string().trim().min(1).max(120),
  status: z.enum(['confirmed', 'unclear']),
  quote: z.string(),
  question: z.string().max(300).default(''),
  reason: z.string().max(300).default(''),
  priority: z.enum(PRIORITIES).default('medium'),
});

export const aiResponseSchema = z.object({
  points: z.array(aiPointSchema),
});

export const aiReplyUpdateSchema = z.object({
  targetPointId: z.string().nullable().default(null),
  slot: z.enum(ALL_SLOTS),
  label: z.string().trim().min(1).max(120),
  status: z.enum(['confirmed', 'unclear']),
  quote: z.string(),
  question: z.string().max(300).default(''),
  reason: z.string().max(300).default(''),
  priority: z.enum(PRIORITIES).default('medium'),
  contradicts: z.boolean().default(false),
});

export const aiReplyResponseSchema = z.object({
  updates: z.array(aiReplyUpdateSchema),
});
