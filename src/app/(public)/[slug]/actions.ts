// lib/articles.ts  (no 'use server': these are plain data readers, not server actions)
import { cacheLife, cacheTag } from 'next/cache';
import type { Prisma } from '@/generated/prisma/client';
import { prisma } from '@/lib/prisma';

const published = { status: 'PUBLISHED' } as const satisfies Prisma.PostWhereInput;

/* ───────────────────────── Full article ───────────────────────── */

const articleArgs = {
    select: {
        id: true,
        slug: true,
        title: true,
        summary: true,
        content: true,
        readingTime: true,
        metaTitle: true,
        metaDescription: true,
        noIndex: true,
        status: true,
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

// export async function getAuthorArticleCount(userId: number): Promise<number> {
//     'use cache';
//     cacheLife('minutes');
//     cacheTag('articles');

//     return prisma.postAuthor.count({ where: { userId, post: published } });
// }

/* ───────────────────────── Build-time slugs ───────────────────────── */

export async function getPublishedSlugs(): Promise<string[]> {
    const rows = await prisma.post.findMany({ where: published, select: { slug: true } });
    return rows.map((r) => r.slug);
}

export async function getAuthorArticleCounts(userIds: number[]): Promise<Record<number, number>> {
    'use cache';
    cacheLife('minutes');
    cacheTag('articles');

    if (userIds.length === 0) return {};
    const rows = await prisma.postAuthor.groupBy({
        by: ['userId'],
        where: { userId: { in: userIds }, post: published },
        _count: { _all: true },
    });
    return Object.fromEntries(rows.map((r) => [r.userId, r._count._all]));
}
