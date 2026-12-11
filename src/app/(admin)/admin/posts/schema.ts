import { z } from 'zod';

const SLUG_RE = /^[\p{L}\p{M}\p{N}]+(?:-[\p{L}\p{M}\p{N}]+)*$/u;

const optionalText = (max: number) =>
    z
        .string()
        .trim()
        .max(max, `Maximum ${max} characters`)
        .transform((v) => v || null);

const bool = z.preprocess((v) => v === 'true' || v === 'on', z.boolean());
const idList = z.array(z.coerce.number().int().positive()).default([]);

export const postSchema = z
    .object({
        type: z.enum(['POST', 'PAGE']),
        title: z.string().trim().min(1, 'Title is required').max(255, 'Maximum 255 characters'),
        slug: z
            .string()
            .trim()
            .toLowerCase()
            .min(1, 'Slug is required')
            .max(255, 'Maximum 255 characters')
            .regex(SLUG_RE, 'Use letters, numbers and single hyphens only'),
        summary: optionalText(500),
        content: z.string().min(1, 'Content is required').max(2_000_000, 'Content is too large'),

        status: z.enum(['DRAFT', 'PUBLISHED']),
        // ISO string produced by the client from the datetime-local input

        imageId: z
            .string()
            .optional()
            .transform((v) => (v ? Number(v) : null))
            .pipe(z.number().int().positive().nullable()),
        categoryIds: idList,
        tagIds: idList,
        authorIds: idList,

        isFeatured: bool,
        allowComments: bool,
        noIndex: bool,

        metaTitle: optionalText(70),
        metaDescription: optionalText(160),
        createdAt: z.coerce.date().default(() => new Date(Date.now())), // remove the default
    })
    .superRefine((d, ctx) => {
        if (d.type === 'POST' && d.categoryIds.length === 0) {
            ctx.addIssue({ code: 'custom', path: ['categoryIds'], message: 'Select at least one category' });
        }
    });

export type FormState =
    | {
          errors?: Partial<Record<string, string[]>>;
          message?: string;
      }
    | undefined;
