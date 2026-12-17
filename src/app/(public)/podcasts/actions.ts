import { connection } from 'next/server';
import { prisma } from '@/lib/prisma';
import type { Podcast } from '@/types/podcast.type';

export const PODCAST_PAGE_SIZE = 12; // multiple of 2 and 3 so grid rows fill evenly

export type PodcastPage = {
    podcasts: Podcast[];
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
};

export async function getPodcastPage({
    page = 1,
    pageSize = PODCAST_PAGE_SIZE,
}: { page?: number; pageSize?: number } = {}): Promise<PodcastPage> {
    await connection();

    const safePage = Math.max(1, Math.floor(page));

    const [total, rows] = await prisma.$transaction([
        prisma.podcast.count(),
        prisma.podcast.findMany({
            orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
            skip: (safePage - 1) * pageSize,
            take: pageSize,
            select: { id: true, slug: true, title: true, youtubeId: true, createdAt: true, updatedAt: true },
        }),
    ]);

    return {
        podcasts: rows.map((p) => ({
            ...p,
            createdAt: p.createdAt.toISOString(),
            updatedAt: p.updatedAt.toISOString(),
        })),
        total,
        page: safePage,
        pageSize,
        totalPages: Math.max(1, Math.ceil(total / pageSize)),
    };
}
