import { cache } from 'react';
import { prisma } from '@/lib/prisma';
import type { CategoryRow } from './schema';

/** All categories as a flat list ordered like a tree, with indent depth. */
export const getCategoryTree = cache(async (): Promise<CategoryRow[]> => {
    const rows = await prisma.category.findMany({
        orderBy: { name: 'asc' },
        select: {
            id: true,
            name: true,
            slug: true,
            description: true,
            parentId: true,
            _count: { select: { postCategories: true, children: true } },
        },
    });

    const byParent = new Map<number | null, typeof rows>();
    for (const row of rows) {
        const list = byParent.get(row.parentId) ?? [];
        list.push(row);
        byParent.set(row.parentId, list);
    }

    const toRow = (r: (typeof rows)[number], depth: number): CategoryRow => ({
        id: r.id,
        name: r.name,
        slug: r.slug,
        description: r.description,
        parentId: r.parentId,
        postCount: r._count.postCategories,
        childCount: r._count.children,
        depth,
    });

    const out: CategoryRow[] = [];
    const seen = new Set<number>();

    const walk = (parentId: number | null, depth: number) => {
        for (const row of byParent.get(parentId) ?? []) {
            if (seen.has(row.id)) continue;
            seen.add(row.id);
            out.push(toRow(row, depth));
            walk(row.id, depth + 1);
        }
    };
    walk(null, 0);

    // Safety net: anything unreachable (corrupt data) still shows up
    for (const row of rows) if (!seen.has(row.id)) out.push(toRow(row, 0));

    return out;
});
