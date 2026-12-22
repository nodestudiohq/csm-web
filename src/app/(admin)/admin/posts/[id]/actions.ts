import 'server-only';

import { notFound } from 'next/navigation';
import { connection } from 'next/server';

import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth/guards';

import type { PostFormInitial } from '../post-form';
import { loadFormOptions } from '../form-options';

/**
 * Loads everything the edit form needs: auth check, post lookup,
 * ownership check, and mapping to serialisable props.
 */
export async function getEditPostData(rawId: string) {
    await connection();
    const session = await requireRole(['ADMIN', 'AUTHOR', 'EDITOR']);

    const id = Number(rawId);
    if (!Number.isInteger(id)) notFound();

    // NOTE: adjust this select to your Prisma schema (relation names, `position` field, etc.)
    const [post, { categories, tags, users, appUrl }] = await Promise.all([
        prisma.post.findUnique({
            where: { id },
            select: {
                id: true,
                ownerId: true,
                type: true,
                title: true,
                slug: true,
                summary: true,
                content: true,
                status: true,
                isFeatured: true,
                allowComments: true,
                noIndex: true,
                metaTitle: true,
                metaDescription: true,
                createdAt: true,
                image: true,
                categories: { select: { categoryId: true } },
                authors: { select: { userId: true } },
                tags: { select: { tagId: true } },
            },
        }),
        loadFormOptions(),
    ]);

    if (!post) notFound();

    const currentUserId = Number(session.user.id);
    const isOwner = post.ownerId === currentUserId;
    const isListedAuthor = post.authors.some((a) => a.userId === currentUserId);
    // ADMIN and EDITOR can edit anything; an AUTHOR needs to be the owner or a listed author
    const canEdit = session.user.role !== 'AUTHOR' || isOwner || isListedAuthor;

    if (!canEdit) notFound();

    // Only plain, serialisable values can cross into the client component (no Date objects)
    const initial: PostFormInitial = {
        id: post.id,
        type: post.type,
        title: post.title,
        slug: post.slug,
        summary: post.summary ?? '',
        content: post.content ?? '',
        status: post.status,
        isFeatured: post.isFeatured,
        allowComments: post.allowComments,
        noIndex: post.noIndex,
        categoryIds: post.categories.map((c) => c.categoryId),
        tagIds: post.tags.map((c) => c.tagId),
        authorIds: post.authors.map((a) => a.userId),
        metaTitle: post.metaTitle ?? '',
        metaDescription: post.metaDescription ?? '',
        createdAt: post.createdAt,
        image: post.image ? { ...post.image, createdAt: post.image.createdAt.toISOString() } : null,
    };

    return { initial, appUrl, currentUserId, categories, tags, users };
}
