import 'server-only';
import { connection } from 'next/server';
import { prisma } from '@/lib/prisma';

export const NEWSLETTERS_PAGE_SIZE = 12;

// Hidden issues are never public
const visible = { isActive: true } as const;

export async function getNewsletterPage({ page = 1 }: { page?: number } = {}) {
    await connection();
    const safePage = Math.max(1, Math.floor(page));

    const [total, items] = await prisma.$transaction([
        prisma.newsletter.count({ where: visible }),
        prisma.newsletter.findMany({
            where: visible,
            orderBy: [{ sentAt: 'desc' }, { id: 'desc' }],
            skip: (safePage - 1) * NEWSLETTERS_PAGE_SIZE,
            take: NEWSLETTERS_PAGE_SIZE,
            select: { slug: true, sentAt: true }, // the HTML is not loaded for the list
        }),
    ]);

    return { items, total, page: safePage, totalPages: Math.max(1, Math.ceil(total / NEWSLETTERS_PAGE_SIZE)) };
}

export async function getNewsletter(slug: string) {
    await connection();
    return prisma.newsletter.findFirst({
        where: { slug, ...visible },
        select: { slug: true, content: true, sentAt: true },
    });
}
