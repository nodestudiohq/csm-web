import 'server-only';
import { connection } from 'next/server';
import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth/auth';
import { prisma } from '@/lib/prisma';
import { Prisma } from '@/generated/prisma/client';

export const ADMIN_PAGE_SIZE = 20;

async function requireStaff() {
    const session = await auth();
    if (!session?.user) redirect('/auth/login');
    if (session.user.role === 'AUTHOR') redirect('/admin');
}

export async function listPodcasts({ q, page }: { q?: string; page: number }) {
    await connection();
    await requireStaff();

    // MySQL: LIKE is case-insensitive by default, so there is no `mode` option
    const where: Prisma.PodcastWhereInput = q ? { OR: [{ title: { contains: q } }, { slug: { contains: q } }] } : {};

    const [total, items] = await prisma.$transaction([
        prisma.podcast.count({ where }),
        prisma.podcast.findMany({
            where,
            orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
            skip: (page - 1) * ADMIN_PAGE_SIZE,
            take: ADMIN_PAGE_SIZE,
            include: { category: { select: { name: true } }, thumbnail: true },
        }),
    ]);

    return { items, total, page, totalPages: Math.max(1, Math.ceil(total / ADMIN_PAGE_SIZE)) };
}

export async function listCategoryOptions() {
    await connection();
    await requireStaff();
    return prisma.podcastCategory.findMany({ orderBy: { name: 'asc' }, select: { id: true, name: true } });
}

export async function listPodcastCategories() {
    await connection();
    await requireStaff();
    return prisma.podcastCategory.findMany({
        orderBy: { name: 'asc' },
        include: { _count: { select: { podcasts: true } } },
    });
}
