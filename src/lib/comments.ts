import 'server-only';
import { prisma } from '@/lib/prisma';
import { CommentStatus } from '@/generated/prisma/client';
import type { PublicComment, PublicReply } from '@/types/comment.type';

export const COMMENTS_PAGE_SIZE = 4;

// authorEmail and ip are never selected, so they can't leak to the client
export const replySelect = {
    id: true,
    authorName: true,
    authorUrl: true,
    content: true,
    createdAt: true,
} as const;

type ReplyRow = { id: number; authorName: string; authorUrl: string | null; content: string; createdAt: Date };

export const toReply = (r: ReplyRow): PublicReply => ({
    id: r.id,
    name: r.authorName,
    url: r.authorUrl,
    content: r.content,
    createdAt: r.createdAt.toISOString(),
});

export async function getCommentsPage(postId: number, cursor?: number | null, take = COMMENTS_PAGE_SIZE) {
    const rows = await prisma.comment.findMany({
        where: { postId, status: CommentStatus.APPROVED, parentId: null },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        take: take + 1, // one extra row tells us whether there is a next page
        ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
        select: {
            ...replySelect,
            replies: {
                where: { status: CommentStatus.APPROVED },
                orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
                select: replySelect,
            },
        },
    });

    const page = rows.slice(0, take);
    const comments: PublicComment[] = page.map((r) => ({ ...toReply(r), replies: r.replies.map(toReply) }));

    return { comments, nextCursor: rows.length > take ? page[page.length - 1].id : null };
}

export function countComments(postId: number) {
    return prisma.comment.count({ where: { postId, status: CommentStatus.APPROVED } });
}
