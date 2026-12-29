import { z } from 'zod';
import { MAX_TEXT_LENGTH, pointSchema } from './reviewSchema.js';

export const createProjectSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, 'Project title is required.')
      .max(120, 'Project title must be 120 characters or fewer.'),
    originalText: z
      .string()
      .trim()
      .min(1, 'Original text is required.')
      .max(MAX_TEXT_LENGTH, `Original text must be ${MAX_TEXT_LENGTH} characters or fewer.`),
    points: z.array(pointSchema).default([]),
    brief: z.record(z.string(), z.any()).default({}),
  })
  .strict();

// Explicitly whitelist only the fields PATCH is allowed to change.
export const updateProjectSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, 'Project title cannot be empty.')
      .max(120, 'Project title must be 120 characters or fewer.')
      .optional(),
    points: z.array(pointSchema).optional(),
    brief: z.record(z.string(), z.any()).optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one field to update (title, points, or brief).',
  });
