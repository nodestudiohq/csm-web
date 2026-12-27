import 'server-only';
import { connection } from 'next/server';
import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth/auth';
import { prisma } from '@/lib/prisma';

export const ADMIN_NEWSLETTERS_PAGE_SIZE = 20;

export async function listNewsletters(page: number) {
    await connection();
    const session = await auth();
    if (!session?.user) redirect('/auth/login');
    if (session.user.role === 'AUTHOR') redirect('/admin');

    const [total, items] = await prisma.$transaction([
        prisma.newsletter.count(),
        prisma.newsletter.findMany({
            orderBy: [{ sentAt: 'desc' }, { id: 'desc' }],
            skip: (page - 1) * ADMIN_NEWSLETTERS_PAGE_SIZE,
            take: ADMIN_NEWSLETTERS_PAGE_SIZE,
            select: { id: true, slug: true, sentAt: true, isActive: true }, // content is not loaded here
        }),
    ]);

    return { items, total, page, totalPages: Math.max(1, Math.ceil(total / ADMIN_NEWSLETTERS_PAGE_SIZE)) };
}
