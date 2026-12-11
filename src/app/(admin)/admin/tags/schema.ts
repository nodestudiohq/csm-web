import z from 'zod';

export const tagSchema = z.object({
    name: z.string().trim().min(1, 'Name is required').max(100, 'Max 100 characters'),
    slug: z
        .string()
        .trim()
        .toLowerCase()
        .min(1, 'Slug is required')
        .max(64, 'Max 64 characters')
        .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use lowercase letters, numbers and single hyphens'),
    description: z.string().trim().max(255, 'Max 255 characters'),
});

export type TagInput = z.infer<typeof tagSchema>;

/** One row of the flattened category tree (parents first, children after). */
export type TagRow = {
    id: number;
    name: string;
    slug: string;
    description: string | null;
    postCount: number;
};

export type TagResult =
    | { ok: true; message: string }
    | { ok: false; message: string; fieldErrors?: Record<string, string> };
