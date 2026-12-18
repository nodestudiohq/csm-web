'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { auth } from '@/lib/auth/auth';
import { prisma } from '@/lib/prisma';
import { CommentStatus, Prisma } from '@/generated/prisma/client';

export type ReplyState = { ok?: boolean; error?: string };

async function requireAdmin() {
    const session = await auth();
    if (!session?.user) redirect('/login');
    // add your role check here
    return session.user;
}

// Public article path = /{slug}; refresh it so the change shows up
async function refresh(slug?: string | null) {
    revalidatePath('/admin/comments');
    if (slug) revalidatePath(`/${slug}`);
}

export async function setCommentStatus(id: number, status: CommentStatus) {
    await requireAdmin();
    try {
        const c = await prisma.comment.update({
            where: { id },
            data: { status },
            select: { post: { select: { slug: true } } },
        });
        await refresh(c.post.slug);
    } catch (err) {
        if (!(err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2025')) throw err;
        await refresh();
    }
}

export async function deleteComment(id: number) {
    await requireAdmin();
    try {
        // replies are removed too (onDelete: Cascade)
        const c = await prisma.comment.delete({ where: { id }, select: { post: { select: { slug: true } } } });
        await refresh(c.post.slug);
    } catch (err) {
        if (!(err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2025')) throw err;
        await refresh();
    }
}

const replySchema = z.object({ body: z.string().trim().min(1, 'Write a reply').max(2000) });

export async function replyToComment(parentId: number, _prev: ReplyState, fd: FormData): Promise<ReplyState> {
    const user = await requireAdmin();

    const parsed = replySchema.safeParse({ body: fd.get('body') });
    if (!parsed.success) return { error: parsed.error.issues[0].message };

    const target = await prisma.comment.findUnique({
        where: { id: parentId },
        select: { id: true, parentId: true, postId: true, post: { select: { slug: true } } },
    });
    if (!target) return { error: 'Comment not found.' };

    // Replies are one level deep: replying to a reply attaches to its parent
    const rootId = target.parentId ?? target.id;

    await prisma.$transaction([
        prisma.comment.create({
            data: {
                postId: target.postId,
                parentId: rootId,
                authorName: user.name ?? 'Editor',
                authorEmail: user.email ?? '',
                content: parsed.data.body,
                status: CommentStatus.APPROVED,
                ip: '',
            },
        }),
        // the visitor's comment is worth publishing if you answered it
        prisma.comment.update({ where: { id: rootId }, data: { status: CommentStatus.APPROVED } }),
    ]);

    await refresh(target.post.slug);
    return { ok: true };
}
