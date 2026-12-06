import 'server-only';

import { prisma } from '@/lib/prisma';
import { connection } from 'next/server';
/*
 * Intentionally NOT cached: no 'use cache', no unstable_cache.
 * Every call hits the DB.
 */

export type Article = {
    slug: string;
    title: string;
    excerpt: string;
    category: { name: string; slug: string };
    author: { name: string; slug: string };
    publishedAt: string; // ISO string
    readMinutes: number;
    views: number;
    image?: string;
    thumbnail?: string;
};

export type Topic = { name: string; slug: string; count: number };
export type AuthorCard = { name: string; slug: string; beat: string; count: number; photo?: string };

// Public content = published regular posts (not PAGE, not DRAFT/DELETED)
const PUBLIC_POST = { status: 'PUBLISHED', type: 'POST' } as const;

const articleSelect = {
    slug: true,
    title: true,
    summary: true,
    readingTime: true,
    viewCount: true,
    createdAt: true, // no publishedAt column yet, see notes
    image: { select: { url: true, thumbUrl: true } },
    // no isPrimary column yet, so take the earliest-attached category
    categories: {
        orderBy: { createdAt: 'asc' },
        take: 1,
        select: { category: { select: { name: true, slug: true } } },
    },
    // byline order
    authors: {
        orderBy: { sortOrder: 'asc' },
        take: 1,
        select: { user: { select: { name: true, slug: true } } },
    },
} as const;

function listPosts(args: { orderBy: object; take: number; where?: object }) {
    return prisma.post.findMany({
        where: { ...PUBLIC_POST, ...args.where },
        orderBy: args.orderBy,
        take: args.take,
        select: articleSelect,
    });
}

type Row = Awaited<ReturnType<typeof listPosts>>[number];

function toArticle(p: Row): Article {
    const category = p.categories[0]?.category;
    const author = p.authors[0]?.user;
    return {
        slug: p.slug,
        title: p.title,
        excerpt: p.summary ?? '',
        category: { name: category?.name ?? 'News', slug: category?.slug ?? 'defence' },
        author: { name: author?.name ?? 'Staff', slug: author?.slug ?? '' },
        publishedAt: p.createdAt.toISOString(),
        readMinutes: p.readingTime ?? 1,
        views: p.viewCount,
        image: p.image?.url ?? undefined,
        thumbnail: p.image?.thumbUrl ?? undefined,
    };
}

export async function getHomeData() {
    await connection();
    const [latestRows, mostReadRows, categoryRows, authorRows] = await Promise.all([
        // hero + 3 latest cards
        listPosts({ orderBy: { createdAt: 'desc' }, take: 4 }),
        listPosts({ orderBy: { viewCount: 'desc' }, take: 5 }),
        prisma.category.findMany({
            orderBy: { name: 'asc' },
            select: {
                name: true,
                slug: true,
                _count: { select: { postCategories: { where: { post: PUBLIC_POST } } } },
            },
        }),
        prisma.user.findMany({
            select: {
                name: true,
                slug: true,
                bio: true,
                photo: { select: { thumbUrl: true, url: true } },
                _count: { select: { postAuthors: { where: { post: PUBLIC_POST } } } },
            },
        }),
    ]);

    const FEATURED_COUNT = 4;

    // 1) flagged posts not already shown above (filtered in SQL, so `take` is accurate)
    let featuredRows = await listPosts({
        where: { isFeatured: true },
        orderBy: { createdAt: 'desc' },
        take: FEATURED_COUNT,
    });

    const [lead, ...latest] = latestRows.map(toArticle);
    const featured = featuredRows.map(toArticle);
    const mostRead = mostReadRows.map(toArticle);

    const topics: Topic[] = categoryRows
        .map((c) => ({ name: c.name, slug: c.slug, count: c._count.postCategories }))
        .filter((c) => c.count > 0);

    const authors: AuthorCard[] = authorRows
        .map((u) => ({
            name: u.name,
            slug: u.slug,
            beat: u.bio ?? '',
            count: u._count.postAuthors,
            photo: u.photo?.thumbUrl ?? u.photo?.url ?? undefined,
        }))
        .filter((u) => u.count > 0)
        .sort((a, b) => b.count - a.count)
        .slice(0, 4);

    return { lead, latest, featured, mostRead, topics, authors };
}
