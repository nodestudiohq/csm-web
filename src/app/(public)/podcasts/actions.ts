import 'server-only';
import { connection } from 'next/server';
import { prisma } from '@/lib/prisma';
import type { Prisma } from '@/generated/prisma/client';
import type { Podcast } from '@/types/podcast.type';

export const PODCAST_PAGE_SIZE = 12; // multiple of 2 and 3 so grid rows fill evenly

const select = {
    id: true,
    slug: true,
    title: true,
    description: true,
    youtubeId: true,
    isPublic: true,
    createdAt: true,
    category: { select: { name: true, slug: true } },
    thumbnail: { select: { url: true } },
} satisfies Prisma.PodcastSelect;

const toPodcast = (p: Prisma.PodcastGetPayload<{ select: typeof select }>): Podcast => ({
    id: p.id,
    slug: p.slug,
    title: p.title,
    description: p.description,
    youtubeId: p.youtubeId,
    thumbnailUrl: p.thumbnail?.url ?? null,
    category: p.category,
    isPublic: p.isPublic,
    createdAt: p.createdAt.toISOString(),
});

const order = [{ createdAt: 'desc' }, { id: 'desc' }] satisfies Prisma.PodcastOrderByWithRelationInput[];
// Private episodes never reach the public site
const visible = { isPublic: true } satisfies Prisma.PodcastWhereInput;

// Home page section
export async function getPodcasts(limit = 12): Promise<Podcast[]> {
    await connection();
    const rows = await prisma.podcast.findMany({ orderBy: order, take: limit, select });
    return rows.map(toPodcast);
}

// Archive page, optionally for one category
export async function getPodcastPage({ page = 1, category }: { page?: number; category?: string } = {}) {
    await connection();
    const safePage = Math.max(1, Math.floor(page));
    const where: Prisma.PodcastWhereInput = category ? { category: { slug: category } } : {};

    const [total, rows] = await prisma.$transaction([
        prisma.podcast.count({ where }),
        prisma.podcast.findMany({
            where,
            orderBy: order,
            skip: (safePage - 1) * PODCAST_PAGE_SIZE,
            take: PODCAST_PAGE_SIZE,
            select,
        }),
    ]);

    return {
        podcasts: rows.map(toPodcast),
        total,
        page: safePage,
        totalPages: Math.max(1, Math.ceil(total / PODCAST_PAGE_SIZE)),
    };
}

// Only categories that have at least one episode
export async function getPodcastCategories() {
    await connection();
    const rows = await prisma.podcastCategory.findMany({
        where: { podcasts: { some: {} } },
        orderBy: { name: 'asc' },
        select: { name: true, slug: true, _count: { select: { podcasts: true } } },
    });
    return rows.map((c) => ({ name: c.name, slug: c.slug, count: c._count.podcasts }));
}
