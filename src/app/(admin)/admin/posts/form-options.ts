import { prisma } from '@/lib/prisma';
import { env } from '@/env'; // adjust to wherever your env helper lives

// Parent-first order with a depth value, used to indent child categories
function flattenCategories<T extends { id: number; parentId: number | null }>(rows: T[]) {
    const byParent = new Map<number | null, T[]>();
    for (const row of rows) {
        const siblings = byParent.get(row.parentId) ?? [];
        siblings.push(row);
        byParent.set(row.parentId, siblings);
    }

    const out: (T & { depth: number })[] = [];
    const walk = (parentId: number | null, depth: number) => {
        for (const row of byParent.get(parentId) ?? []) {
            out.push({ ...row, depth });
            walk(row.id, depth + 1);
        }
    };
    walk(null, 0);
    return out;
}

/** Categories (flattened, indented) and users needed by <PostForm />. Used by both new and edit pages. */
export async function loadFormOptions() {
    const [categories, tagRows, users] = await Promise.all([
        prisma.category.findMany({
            orderBy: { name: 'asc' },
            select: {
                id: true,
                slug: true,
                name: true,
                description: true,
                parentId: true,
                _count: { select: { children: true } },
            },
        }),
        prisma.tag.findMany({
            orderBy: { name: 'asc' },
            select: {
                id: true,
                slug: true,
                name: true,
                description: true,
            },
        }),
        prisma.user.findMany({
            orderBy: { name: 'asc' },
            select: { id: true, name: true },
        }),
    ]);

    return {
        // Without a trailing slash, shown in front of the slug in the form
        appUrl: env.APP_URL.replace(/\/+$/, ''),
        categories: flattenCategories(
            categories.map(({ _count, ...category }) => ({
                ...category,
                postCount: 0,
                childCount: _count.children,
            }))
        ),
        tags: tagRows.map((tag) => ({ ...tag, postCount: 0 })),
        users,
    };
}
