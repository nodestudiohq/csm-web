import { connection } from 'next/server';
import { prisma } from '@/lib/prisma';
import { Prisma } from '@/generated/prisma/client';

export const ADMIN_PAGE_SIZE = 20;

export async function listPodcasts({ q, page }: { q?: string; page: number }) {
    await connection();

    const where: Prisma.PodcastWhereInput = q
        ? {
              OR: [{ title: { contains: q } }, { slug: { contains: q } }],
          }
        : {};

    const [total, items] = await prisma.$transaction([
        prisma.podcast.count({ where }),
        prisma.podcast.findMany({
            where,
            orderBy: { id: 'desc' },
            skip: (page - 1) * ADMIN_PAGE_SIZE,
            take: ADMIN_PAGE_SIZE,
        }),
    ]);

    return { items, total, page, totalPages: Math.max(1, Math.ceil(total / ADMIN_PAGE_SIZE)) };
}

export async function getPodcast(id: number) {
    await connection();
    return prisma.podcast.findUnique({ where: { id } });
}
