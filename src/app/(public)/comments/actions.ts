'use server';

import { headers } from 'next/headers';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { CommentStatus, PostStatus, PostType } from '@/generated/prisma/client';
import { getCommentsPage, replySelect, toReply } from '@/lib/comments';
import type { CommentFormState } from '@/types/comment.type';

const IP_WINDOW_MS = 10 * 60_000;
const IP_MAX = 5; // comments per IP per 10 minutes

function isHttpUrl(v: string) {
    try {
        const u = new URL(v);
        return u.protocol === 'http:' || u.protocol === 'https:';
    } catch {
        return false;
    }
}

const schema = z.object({
    name: z.string().trim().min(2, 'Please enter your name').max(64, 'Name is too long'),
    email: z.string().trim().toLowerCase().email('Enter a valid email').max(255),
    url: z
        .string()
        .trim()
        .max(255)
        .refine((v) => v === '' || isHttpUrl(v), 'Enter a full URL starting with https://'),
    content: z.string().trim().min(3, 'Comment is too short').max(2000, 'Comment is too long (2000 characters max)'),
});

// In-memory limiter (per instance), same idea as the subscribe action
const ipHits = new Map<string, { count: number; resetAt: number }>();

function limited(ip: string) {
    const now = Date.now();
    if (ipHits.size > 5_000) {
        for (const [k, v] of ipHits) if (v.resetAt <= now) ipHits.delete(k);
    }
    let e = ipHits.get(ip);
    if (!e || e.resetAt <= now) {
        e = { count: 0, resetAt: now + IP_WINDOW_MS };
        ipHits.set(ip, e);
    }
    return ++e.count > IP_MAX;
}

async function clientIp() {
    const h = await headers();
    return (
        h.get('cf-connecting-ip')?.trim() ||
        h.get('x-real-ip')?.trim() ||
        h.get('x-forwarded-for')?.split(',')[0].trim() ||
        'unknown'
    );
}

export async function loadMoreComments(postId: number, cursor: number) {
    if (!Number.isInteger(postId) || !Number.isInteger(cursor)) return { comments: [], nextCursor: null };
    return getCommentsPage(postId, cursor);
}

export async function submitComment(
    postId: number,
    parentId: number | null,
    _prev: CommentFormState,
    fd: FormData
): Promise<CommentFormState> {
    // Honeypot: pretend it worked so bots learn nothing
    const trap = fd.get('company');
    if (typeof trap === 'string' && trap.trim() !== '') {
        return { ok: true, message: 'Thanks! Your comment will appear once it has been reviewed.' };
    }

    const values = {
        name: String(fd.get('name') ?? '').slice(0, 64),
        email: String(fd.get('email') ?? '').slice(0, 255),
        url: String(fd.get('url') ?? '').slice(0, 255),
        content: String(fd.get('content') ?? '').slice(0, 2000),
    };

    const parsed = schema.safeParse(values);
    if (!parsed.success) return { fieldErrors: parsed.error.flatten().fieldErrors, values };
    const { name, email, url, content } = parsed.data;

    const ip = await clientIp();
    if (limited(ip)) return { error: 'You are commenting too fast. Please try again in a few minutes.', values };

    try {
        // Only live articles accept comments
        const post = await prisma.post.findFirst({
            where: { id: postId, type: PostType.POST, status: PostStatus.PUBLISHED },
            select: { id: true },
        });
        if (!post) return { error: 'This article is not accepting comments.', values };

        // Replies are one level deep: replying to a reply attaches to its parent
        let rootId: number | null = null;
        if (parentId) {
            const parent = await prisma.comment.findFirst({
                where: { id: parentId, postId, status: CommentStatus.APPROVED },
                select: { id: true, parentId: true },
            });
            if (!parent) return { error: 'The comment you are replying to is no longer available.', values };
            rootId = parent.parentId ?? parent.id;
        }

        // Same person posting the same text again (double click, retry)
        const duplicate = await prisma.comment.findFirst({
            where: { postId, authorEmail: email, content, createdAt: { gte: new Date(Date.now() - 60 * 60_000) } },
            select: { id: true },
        });
        if (duplicate) return { ok: true, message: 'Thanks, we already received this comment.', values };

        // Link-heavy comments are almost always spam
        const links = (content.match(/https?:\/\/|www\./gi) ?? []).length;
        let status: CommentStatus = CommentStatus.PENDING;

        if (links > 2) {
            status = CommentStatus.SPAM;
        } else {
            // Returning commenters with an approved comment skip the queue
            const trusted = await prisma.comment.count({
                where: { authorEmail: email, status: CommentStatus.APPROVED },
            });
            if (trusted > 0) status = CommentStatus.APPROVED;
        }

        const created = await prisma.comment.create({
            data: {
                postId,
                parentId: rootId,
                authorName: name,
                authorEmail: email,
                authorUrl: url || null,
                ip: ip.slice(0, 64),
                content,
                status,
            },
            select: replySelect,
        });

        if (status === CommentStatus.APPROVED) {
            return {
                ok: true,
                message: 'Thanks! Your comment is now live.',
                values,
                comment: toReply(created),
                parentId: rootId,
            };
        }
        // spam gets the same message as pending, so spammers learn nothing
        return { ok: true, message: 'Thanks! Your comment will appear once it has been reviewed.', values };
    } catch (err) {
        console.error('[comments]', err);
        return { error: 'Something went wrong. Please try again in a moment.', values };
    }
}
