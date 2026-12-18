import { connection } from 'next/server';
import { prisma } from '@/lib/prisma';
import { CommentStatus, Prisma } from '@/generated/prisma/client';

export const COMMENTS_PAGE_SIZE = 20;
export type StatusFilter = CommentStatus | 'ALL';

export async function listComments({ status, q, page }: { status: StatusFilter; q?: string; page: number }) {
    await connection();

    const where: Prisma.CommentWhereInput = {
        ...(status !== 'ALL' && { status }),
        ...(q && {
            OR: [{ authorName: { contains: q } }, { authorEmail: { contains: q } }, { content: { contains: q } }],
        }),
    };

    const [total, items] = await prisma.$transaction([
        prisma.comment.count({ where }),
        prisma.comment.findMany({
            where,
            orderBy: { createdAt: 'desc' },
            skip: (page - 1) * COMMENTS_PAGE_SIZE,
            take: COMMENTS_PAGE_SIZE,
            include: {
                post: { select: { title: true, slug: true } },
                parent: { select: { authorName: true } },
                _count: { select: { replies: true } },
            },
        }),
    ]);

    return { items, total, page, totalPages: Math.max(1, Math.ceil(total / COMMENTS_PAGE_SIZE)) };
}

export async function getCommentCounts() {
    await connection();
    const groups = await prisma.comment.groupBy({ by: ['status'], _count: { _all: true } });
    const counts = { PENDING: 0, APPROVED: 0, SPAM: 0 } as Record<CommentStatus, number>;
    for (const g of groups) counts[g.status] = g._count._all;
    return counts;
}
