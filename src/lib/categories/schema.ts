import { z } from 'zod';

export const categorySchema = z.object({
    name: z.string().trim().min(1, 'Name is required').max(100, 'Max 100 characters'),
    slug: z
        .string()
        .trim()
        .toLowerCase()
        .min(1, 'Slug is required')
        .max(64, 'Max 64 characters')
        .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use lowercase letters, numbers and single hyphens'),
    description: z.string().trim().max(255, 'Max 255 characters'),
    parentId: z.number().int().positive().nullable(),
});

export type CategoryInput = z.infer<typeof categorySchema>;

/** One row of the flattened category tree (parents first, children after). */
export type CategoryRow = {
    id: number;
    name: string;
    slug: string;
    description: string | null;
    parentId: number | null;
    postCount: number;
    childCount: number;
    depth: number;
};

export type CategoryResult =
    | { ok: true; message: string }
    | { ok: false; message: string; fieldErrors?: Record<string, string> };

/** Every category below `id`, so the parent picker can't offer them. */
export function getDescendantIds(rows: CategoryRow[], id: number) {
    const out = new Set<number>();
    const queue = [id];
    while (queue.length) {
        const current = queue.pop()!;
        for (const row of rows) {
            if (row.parentId === current && !out.has(row.id)) {
                out.add(row.id);
                queue.push(row.id);
            }
        }
    }
    return out;
}
