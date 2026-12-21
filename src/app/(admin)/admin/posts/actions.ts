'use server';

import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import sanitizeHtml from 'sanitize-html';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { AuditType, PostAuthorRole, Prisma } from '@/generated/prisma/client';

import { postSchema, type FormState } from './schema';
import { requireRole } from '@/lib/auth/guards';
import { slugify } from '@/lib/slug';

const WORDS_PER_MINUTE = 200;

// Whitelist matching what the editor can produce; everything else is stripped
const HTML_OPTIONS: sanitizeHtml.IOptions = {
    allowedTags: [
        'h2',
        'h3',
        'h4',
        'p',
        'br',
        'strong',
        'em',
        'u',
        's',
        'sub',
        'sup',
        'blockquote',
        'ul',
        'ol',
        'li',
        'pre',
        'code',
        'a',
        'img',
        'hr',
        // tables
        'table',
        'thead',
        'tbody',
        'tfoot',
        'tr',
        'th',
        'td',
        'caption',
        'colgroup',
        'col',
    ],
    allowedAttributes: {
        a: ['href', 'target', 'rel'],
        // `style` is needed for the centered-image style the editor adds; see allowedStyles below
        img: ['src', 'alt', 'width', 'height', 'style'],
        th: ['colspan', 'rowspan', 'colwidth'],
        td: ['colspan', 'rowspan', 'colwidth'],
        col: ['span'],
        colgroup: ['span'],
    },
    // Only the exact declarations the editor writes on images survive; any other CSS is dropped
    allowedStyles: {
        img: {
            display: [/^block$/],
            'margin-left': [/^auto$/],
            'margin-right': [/^auto$/],
            height: [/^auto$/],
            'max-width': [/^100%$/],
        },
    },
    allowedClasses: { code: ['language-*'] },
    allowedSchemes: ['http', 'https', 'mailto', 'tel'],
    allowedSchemesByTag: { img: ['http', 'https'] },
    allowProtocolRelative: false,
    transformTags: { a: sanitizeHtml.simpleTransform('a', { rel: 'noopener noreferrer' }) },
};

const plainText = (html: string) => sanitizeHtml(html, { allowedTags: [], allowedAttributes: {} }).trim();

function estimateReadingTime(text: string) {
    const words = text.split(/\s+/).filter(Boolean).length;
    return Math.min(65535, Math.max(1, Math.ceil(words / WORDS_PER_MINUTE)));
}

async function clientIp() {
    return (await headers()).get('x-forwarded-for')?.split(',')[0]?.trim().slice(0, 64) ?? 'unknown';
}

// Shared by create and update: validate the form, sanitize the HTML, make sure there is content
async function preparePost(formData: FormData) {
    const parsed = postSchema.safeParse({
        ...Object.fromEntries(formData),
        categoryIds: formData.getAll('categoryIds'),
        authorIds: formData.getAll('authorIds'),
        tagIds: formData.getAll('tagIds'),
    });

    if (!parsed.success) {
        return { error: { errors: z.flattenError(parsed.error).fieldErrors } as FormState };
    }

    const d = parsed.data;
    const content = sanitizeHtml(d.content, HTML_OPTIONS);
    const text = plainText(content);

    if (!text && !/<img\b/i.test(content)) {
        return { error: { errors: { content: ['Content is required'] } } as FormState };
    }

    return { d, content, text };
}

function authorRows(userIds: number[]) {
    return userIds.map((userId, i) => ({
        userId,
        role: i === 0 ? PostAuthorRole.AUTHOR : PostAuthorRole.CO_AUTHOR,
        sortOrder: i,
    }));
}

type Session = Awaited<ReturnType<typeof requireRole>>;

// ADMIN and EDITOR can edit anything; AUTHORs only posts they own or co-author.
// NOTE: adjust `session.user.role` to however your session exposes the role.
function canEditPost(session: Session, post: { ownerId: number; authors: { userId: number }[] }) {
    const me = Number(session.user.id);
    if (session.user.role === 'ADMIN' || session.user.role === 'EDITOR') return true;
    return post.ownerId === me || post.authors.some((a) => a.userId === me);
}

function knownErrorToState(e: unknown): FormState | null {
    if (e instanceof Prisma.PrismaClientKnownRequestError) {
        if (e.code === 'P2002') return { errors: { slug: ['This slug is already in use'] } };
        if (e.code === 'P2003') {
            return { message: 'A selected category, author or image no longer exists. Reload and try again.' };
        }
        if (e.code === 'P2025') return { message: 'This post no longer exists.' };
    }
    return null;
}

export async function createPost(_prev: FormState, formData: FormData): Promise<FormState> {
    const session = await requireRole(['ADMIN', 'AUTHOR', 'EDITOR']);
    const me = Number(session.user.id);

    const prepared = await preparePost(formData);
    if ('error' in prepared) return prepared.error;
    const { d, content, text } = prepared;

    // First author is the primary byline; fall back to the current user
    const authorIds = d.authorIds.length ? [...new Set(d.authorIds)] : [me];

    let postId: number;
    try {
        const post = await prisma.post.create({
            data: {
                type: d.type,
                slug: d.slug,
                title: d.title,
                summary: d.summary,
                content,
                readingTime: estimateReadingTime(text),
                ownerId: me,
                imageId: d.imageId,
                metaTitle: d.metaTitle,
                metaDescription: d.metaDescription,
                noIndex: d.noIndex,
                status: d.status,
                isFeatured: d.isFeatured,
                allowComments: d.allowComments,
                createdAt: d.createdAt,
                categories: {
                    createMany: { data: d.categoryIds.map((categoryId) => ({ categoryId })) },
                },
                tags: {
                    createMany: { data: d.tagIds.map((tagId) => ({ tagId: tagId })) },
                },
                authors: {
                    createMany: { data: authorRows(authorIds) },
                },
                // Initial snapshot so the revision history starts at creation
                revisions: {
                    create: { userId: me, title: d.title, content, highlight: d.summary ?? '' },
                },
            },
            select: { id: true },
        });
        postId = post.id;
    } catch (e) {
        const state = knownErrorToState(e);
        if (state) return state;
        throw e;
    }

    await prisma.audit.create({
        data: {
            type: AuditType.CREATE,
            message: `Created ${d.type.toLowerCase()} "${d.title}" (#${postId})`,
            ip: await clientIp(),
            userId: me,
        },
    });

    redirect('/admin/posts');
}

export async function updatePost(id: number, _prev: FormState, formData: FormData): Promise<FormState> {
    const session = await requireRole(['ADMIN', 'AUTHOR', 'EDITOR']);
    const me = Number(session.user.id);

    const existing = await prisma.post.findUnique({
        where: { id },
        select: {
            id: true,
            title: true,
            summary: true,
            content: true,
            status: true,
            ownerId: true,
            authors: { orderBy: { sortOrder: 'asc' }, select: { userId: true } },
            // Latest snapshot, so autosaves don't hide the change from the revision history
            revisions: { orderBy: { id: 'desc' }, take: 1, select: { title: true, content: true, highlight: true } },
        },
    });

    if (!existing) return { message: 'This post no longer exists.' };

    if (!canEditPost(session, existing)) {
        return { message: 'You are not allowed to edit this post.' };
    }

    const prepared = await preparePost(formData);
    if ('error' in prepared) return prepared.error;
    const { d, content, text } = prepared;

    // PUBLISHED: keep the original publish date, or set it now if this is the first publish.
    // DRAFT: clear it, so republishing later gets a fresh date.
    // DELETED: keep whatever it was, so restoring doesn't lose it.

    // If the form sent no authors, keep the current ones instead of replacing them
    const authorIds = d.authorIds.length ? [...new Set(d.authorIds)] : existing.authors.map((a) => a.userId);

    // Only add a revision when something a reader would see changed since the last snapshot
    const last = existing.revisions[0];
    const contentChanged = last
        ? last.title !== d.title || last.content !== content || last.highlight !== (d.summary ?? '')
        : existing.title !== d.title || existing.content !== content || (existing.summary ?? '') !== (d.summary ?? '');

    try {
        // One nested update, so categories, authors and the post change together or not at all
        await prisma.post.update({
            where: { id },
            data: {
                type: d.type,
                slug: d.slug,
                title: d.title,
                summary: d.summary,
                content,
                readingTime: estimateReadingTime(text),
                imageId: d.imageId,
                metaTitle: d.metaTitle,
                metaDescription: d.metaDescription,
                noIndex: d.noIndex,
                status: d.status,
                isFeatured: d.isFeatured,
                allowComments: d.allowComments,
                createdAt: d.createdAt,
                categories: {
                    deleteMany: {},
                    createMany: { data: d.categoryIds.map((categoryId) => ({ categoryId })) },
                },
                tags: {
                    deleteMany: {},
                    createMany: { data: d.tagIds.map((tagId) => ({ tagId: tagId })) },
                },
                authors: {
                    deleteMany: {},
                    createMany: { data: authorRows(authorIds) },
                },
                ...(contentChanged && {
                    revisions: {
                        create: { userId: me, title: d.title, content, highlight: d.summary ?? '' },
                    },
                }),
            },
        });
    } catch (e) {
        const state = knownErrorToState(e);
        if (state) return state;
        throw e;
    }

    const statusNote = existing.status !== d.status ? `, status ${existing.status} → ${d.status}` : '';
    await prisma.audit.create({
        data: {
            type: AuditType.UPDATE, // make sure this value exists in your AuditType enum
            message: `Updated ${d.type.toLowerCase()} "${d.title}" (#${id})${statusNote}`,
            ip: await clientIp(),
            userId: me,
        },
    });

    redirect('/admin/posts');
}

// ---------------------------------------------------------------------------
// Autosave: saves a DRAFT quietly (no redirect, no audit entry, no new revision)
// ---------------------------------------------------------------------------

// Drafts can be incomplete, so this is deliberately looser than postSchema
const autosaveSchema = z.object({
    type: z.enum(['POST', 'PAGE']),
    title: z.string().trim().min(1).max(255),
    slug: z.string().max(255),
    summary: z.string().max(500),
    content: z.string(),
    metaTitle: z.string().max(70),
    metaDescription: z.string().max(160),
    noIndex: z.boolean(),
    isFeatured: z.boolean(),
    allowComments: z.boolean(),
    createdAt: z.coerce.date().default(() => new Date()),
    imageId: z.number().int().nullable(),
    categoryIds: z.array(z.number().int()),
    tagIds: z.array(z.number().int()),
    authorIds: z.array(z.number().int()),
});

export type AutosaveInput = z.input<typeof autosaveSchema>;
export type AutosaveResult = { ok: true; id: number; savedAt: string } | { ok: false; message: string };

/** Pass `id = null` to create the draft on the first autosave; afterwards pass the returned id. */
export async function autosavePost(id: number | null, input: AutosaveInput): Promise<AutosaveResult> {
    const session = await requireRole(['ADMIN', 'AUTHOR', 'EDITOR']);
    const me = Number(session.user.id);

    const parsed = autosaveSchema.safeParse(input);
    if (!parsed.success) return { ok: false, message: 'A title is required.' };
    const d = parsed.data;

    const content = sanitizeHtml(d.content, HTML_OPTIONS);
    const text = plainText(content);

    const slug = slugify(d.slug) || slugify(d.title) || `draft-${Date.now()}`;

    const fields = {
        type: d.type,
        slug: slug,
        title: d.title,
        summary: d.summary || null,
        content,
        readingTime: estimateReadingTime(text),
        imageId: d.imageId,
        metaTitle: d.metaTitle || null,
        metaDescription: d.metaDescription || null,
        noIndex: d.noIndex,
        isFeatured: d.isFeatured,
        allowComments: d.allowComments,
        createdAt: d.createdAt,
    };

    try {
        if (id === null) {
            const authorIds = d.authorIds.length ? [...new Set(d.authorIds)] : [me];
            const post = await prisma.post.create({
                data: {
                    ...fields,
                    status: 'DRAFT',
                    ownerId: me,
                    categories: { createMany: { data: d.categoryIds.map((categoryId) => ({ categoryId })) } },
                    authors: { createMany: { data: authorRows(authorIds) } },
                    revisions: { create: { userId: me, title: d.title, content, highlight: d.summary } },
                },
                select: { id: true },
            });
            return { ok: true, id: post.id, savedAt: new Date().toISOString() };
        }

        const existing = await prisma.post.findUnique({
            where: { id },
            select: {
                status: true,
                ownerId: true,
                authors: { orderBy: { sortOrder: 'asc' }, select: { userId: true } },
            },
        });

        if (!existing) return { ok: false, message: 'This post no longer exists.' };
        if (!canEditPost(session, existing)) return { ok: false, message: 'You are not allowed to edit this post.' };
        // Never let autosave touch a post that is live (or deleted)
        if (existing.status !== 'DRAFT') return { ok: false, message: 'Autosave only works on drafts.' };

        const authorIds = d.authorIds.length ? [...new Set(d.authorIds)] : existing.authors.map((a) => a.userId);

        await prisma.post.update({
            where: { id },
            data: {
                ...fields,
                categories: {
                    deleteMany: {},
                    createMany: { data: d.categoryIds.map((categoryId) => ({ categoryId })) },
                },
                tags: {
                    deleteMany: {},
                    createMany: { data: d.tagIds.map((tagId) => ({ tagId })) },
                },
                authors: { deleteMany: {}, createMany: { data: authorRows(authorIds) } },
            },
        });

        return { ok: true, id, savedAt: new Date().toISOString() };
    } catch (e) {
        const state = knownErrorToState(e);
        if (state) return { ok: false, message: state.errors?.slug?.[0] ?? state.message ?? 'Could not autosave.' };
        throw e;
    }
}
