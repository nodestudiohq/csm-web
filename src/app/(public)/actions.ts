import 'server-only';

import { prisma } from '@/lib/prisma';
import { cacheLife, cacheTag } from 'next/cache';
import { Article } from '@/types/article.type';
import { Prisma } from '@/generated/prisma/client';
import { Category } from '@/types/category.type';
/*
 * Intentionally NOT cached: no 'use cache', no unstable_cache.
 * Every call hits the DB.
 */

const postSelect = {
    slug: true,
    title: true,
    summary: true,
    readingTime: true,
    metaTitle: true,
    metaDescription: true,
    createdAt: true,
    image: {
        select: {
            url: true,
            thumbUrl: true,
        },
    },
    categories: {
        orderBy: { createdAt: 'asc' },
        take: 1,
        select: {
            category: {
                select: {
                    name: true,
                    slug: true,
                },
            },
        },
    },
    authors: {
        orderBy: { sortOrder: 'asc' },
        select: {
            user: {
                select: {
                    name: true,
                    slug: true,
                    photo: {
                        select: {
                            url: true,
                            thumbUrl: true,
                        },
                    },
                },
            },
        },
    },
} satisfies Prisma.PostSelect;

type Row = Prisma.PostGetPayload<{
    select: typeof postSelect;
}>;

function toArticle(p: Row): Article {
    return {
        slug: p.slug,
        title: p.title,
        summary: p.summary ?? undefined,
        readMinutes: p.readingTime ?? 1,
        meta: {
            title: p.metaTitle ?? p.title,
            description: p.metaDescription ?? '',
        },
        image: p.image
            ? {
                  url: p.image.url,
                  thumbnail: p.image.thumbUrl ?? undefined,
              }
            : undefined,
        categories: p.categories.map(({ category }) => ({
            name: category.name,
            slug: category.slug,
        })),
        authors: p.authors.map(({ user }) => ({
            name: user.name,
            slug: user.slug,
            photo: user.photo
                ? {
                      url: user.photo.url,
                      thumbnail: user.photo.thumbUrl ?? undefined,
                  }
                : undefined,
        })),
        createdAt: p.createdAt.toISOString(),
    };
}

export async function getData() {
    'use cache';

    cacheLife('minutes');
    cacheTag('homepage-data');

    const where = {
        status: 'PUBLISHED',
        type: 'POST',
    } as const;

    const [postRows, featuredRows, mostRows, categoryRows, podcastRows] = await Promise.all([
        prisma.post.findMany({
            where,
            select: postSelect,
            take: 9,
            orderBy: {
                createdAt: 'desc',
            },
        }),

        prisma.post.findMany({
            where: {
                ...where,
                isFeatured: true,
            },
            select: postSelect,
            take: 8,
            orderBy: {
                createdAt: 'desc',
            },
        }),

        prisma.post.findMany({
            where,
            select: postSelect,
            take: 5,
            orderBy: {
                viewCount: 'desc',
            },
        }),

        prisma.category.findMany({
            select: {
                name: true,
                slug: true,
            },
            orderBy: {
                name: 'asc',
            },
        }),
        prisma.podcast.findMany({
            orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
            take: 4,
            select: {
                id: true,
                slug: true,
                title: true,
                description: true,
                youtubeId: true,
                thumbnail: true,
                category: true,
                createdAt: true,
                updatedAt: true,
            },
        }),
    ]);

    const postsOld = postRows.map(toArticle);
    const featured = featuredRows.map(toArticle);
    const mostReads = mostRows.map(toArticle);

    const categories: Category[] = categoryRows.map((category) => ({
        name: category.name,
        slug: category.slug,
    }));

    const lead = postsOld[0] ?? undefined;
    const posts = postsOld.filter((item) => item.slug !== lead.slug);
    const podcasts = podcastRows.map((p) => ({
        ...p,
        createdAt: p.createdAt.toISOString(),
        updatedAt: p.updatedAt.toISOString(),
        thumbnailUrl: p.thumbnail?.thumbUrl ?? null,
    }));
    return {
        lead,
        posts,
        featured,
        mostReads,
        categories,
        podcasts,
    };
}
