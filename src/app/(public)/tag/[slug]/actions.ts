import { connection } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getArticlePage, type ArticlePage } from '@/lib/article/helper';

export type TagInfo = { name: string; slug: string; description?: string };

// A tag only counts as "in use" if it has at least one live article
const hasLivePosts = { postTags: { some: { post: { type: 'POST', status: 'PUBLISHED' } } } } as const;

export async function getTag(slug: string): Promise<TagInfo | null> {
    await connection();
    const tag = await prisma.tag.findUnique({
        where: { slug },
        select: { name: true, slug: true, description: true },
    });
    if (!tag) return null;
    return { name: tag.name, slug: tag.slug, description: tag.description ?? undefined };
}

export function getArticlesByTag(slug: string, opts?: { page?: number; pageSize?: number }): Promise<ArticlePage> {
    return getArticlePage({ tags: { some: { tag: { slug } } } }, opts);
}

// Most-used tags (live articles only), for the chips under the page header
export async function getPopularTags(take = 12): Promise<TagInfo[]> {
    await connection();
    const rows = await prisma.tag.findMany({
        where: hasLivePosts,
        orderBy: [{ postTags: { _count: 'desc' } }, { name: 'asc' }],
        take,
        select: { name: true, slug: true },
    });
    return rows;
}
