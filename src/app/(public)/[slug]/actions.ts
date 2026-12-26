import { cacheLife, cacheTag } from 'next/cache';
import type { Prisma } from '@/generated/prisma/client';
import { prisma } from '@/lib/prisma';

const published = { status: 'PUBLISHED', type: 'POST' } as const satisfies Prisma.PostWhereInput;

/* ───────────────────────── Full article ───────────────────────── */

const articleArgs = {
    select: {
        id: true,
        type: true,
        slug: true,
        title: true,
        summary: true,
        content: true,
        readingTime: true,
        metaTitle: true,
        metaDescription: true,
        noIndex: true,
        status: true,
        allowComments: true,
        createdAt: true,
        updatedAt: true,
        image: { select: { url: true, alt: true, width: true, height: true } },
        categories: { select: { category: { select: { id: true, slug: true, name: true } } } },
        authors: {
            orderBy: { sortOrder: 'asc' },
            select: {
                user: {
                    select: {
                        id: true,
                        name: true,
                        slug: true,
                        bio: true,
                        photo: { select: { url: true, thumbUrl: true } },
                    },
                },
            },
        },
    },
} satisfies Prisma.PostDefaultArgs;

export type Article = Prisma.PostGetPayload<typeof articleArgs>;
export type ArticleAuthor = Article['authors'][number]['user'];

export async function getArticle(slug: string): Promise<Article | null> {
    'use cache';
    cacheLife('minutes');
    cacheTag('articles', `article:${slug}`);
    return prisma.post.findFirst({ where: { slug }, ...articleArgs });
}

// Not cached, no tag revalidation. updateMany never throws on a missing row,
// and the published filter keeps drafts out of the count.
export async function incrementViewCount(slug: string): Promise<void> {
    try {
        await prisma.post.updateMany({
            where: { slug, ...published },
            data: { viewCount: { increment: 1 } },
        });
    } catch (err) {
        console.error('[views]', err);
    }
}
/* ───────────────────────── Lightweight cards ───────────────────────── */

const summaryArgs = {
    select: {
        id: true,
        slug: true,
        title: true,
        summary: true,
        readingTime: true,
        createdAt: true,
        image: { select: { url: true, thumbUrl: true, alt: true } },
        categories: { select: { category: { select: { slug: true, name: true } } } },
    },
} satisfies Prisma.PostDefaultArgs;

export type ArticleSummary = Prisma.PostGetPayload<typeof summaryArgs>;

export async function getRelatedArticles(postId: number, categoryIds: number[], take = 3): Promise<ArticleSummary[]> {
    'use cache';
    cacheLife('minutes');
    cacheTag('articles');

    if (categoryIds.length === 0) return [];
    return prisma.post.findMany({
        where: { ...published, id: { not: postId }, categories: { some: { categoryId: { in: categoryIds } } } },
        orderBy: { createdAt: 'desc' },
        take,
        ...summaryArgs,
    });
}

export async function getRecentArticles(excludePostId: number, take = 4): Promise<ArticleSummary[]> {
    'use cache';
    cacheLife('minutes');
    cacheTag('articles');

    return prisma.post.findMany({
        where: { ...published, id: { not: excludePostId } },
        orderBy: { createdAt: 'desc' },
        take,
        ...summaryArgs,
    });
}

/* ───────────────────────── Build-time slugs ───────────────────────── */

export async function getPublishedSlugs(): Promise<string[]> {
    const rows = await prisma.post.findMany({ where: published, select: { slug: true } });
    return rows.map((r) => r.slug);
}
