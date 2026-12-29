'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { auth } from '@/lib/auth/auth';
import { prisma } from '@/lib/prisma';
import { slugify } from '@/lib/slug';
import { parseYoutubeId } from '@/lib/youtube';
import { Prisma } from '@/generated/prisma/client';

export type PodcastFormState = {
    ok?: boolean;
    error?: string;
    fieldErrors?: Record<string, string[] | undefined>;
};

// Server actions are public POST endpoints, so check the role here, not only in proxy.ts
async function requireStaff() {
    const session = await auth();
    if (!session?.user) redirect('/auth/login');
    if (session.user.role === 'AUTHOR') redirect('/admin');
}

const blank = (v: FormDataEntryValue | null) => {
    const s = typeof v === 'string' ? v.trim() : '';
    return s === '' ? undefined : s;
};

const schema = z.object({
    title: z.string().min(1, 'Title is required').max(200),
    slug: z.string().max(200).optional(),
    description: z.string().max(2000, 'Description is too long (2000 characters max)').optional(),
    categoryId: z.coerce.number({ error: 'Choose a category' }).int('Choose a category').positive('Choose a category'),
    youtubeUrl: z
        .string()
        .optional()
        .refine((v) => v === undefined || parseYoutubeId(v) !== null, 'Enter a valid YouTube URL'),
    thumbnailId: z.coerce.number().int().positive().optional(),
    isPublic: z.enum(['true', 'false']).transform((v) => v === 'true'),
    createdAt: z
        .string()
        .regex(/^\d{4}-\d{2}-\d{2}$/, 'Pick a valid date')
        .refine((v) => !Number.isNaN(new Date(`${v}T00:00:00Z`).getTime()), 'Pick a valid date'),
});

function parse(fd: FormData) {
    return schema.safeParse({
        title: blank(fd.get('title')),
        slug: blank(fd.get('slug')),
        description: blank(fd.get('description')),
        categoryId: blank(fd.get('categoryId')),
        youtubeUrl: blank(fd.get('youtubeUrl')),
        thumbnailId: blank(fd.get('thumbnailId')),
        isPublic: String(fd.get('isPublic') ?? 'true'),
        createdAt: blank(fd.get('createdAt')),
    });
}

function toData(d: z.infer<typeof schema>) {
    return {
        title: d.title,
        slug: slugify(d.slug || d.title),
        description: d.description ?? null,
        categoryId: d.categoryId,
        youtubeId: d.youtubeUrl ? parseYoutubeId(d.youtubeUrl) : null, // empty field = no video
        thumbnailId: d.thumbnailId ?? null,
        isPublic: d.isPublic,
        createdAt: new Date(`${d.createdAt}T00:00:00Z`), // UTC midnight
    };
}

function failure(err: unknown): PodcastFormState {
    if (err instanceof Prisma.PrismaClientKnownRequestError) {
        if (err.code === 'P2002') return { fieldErrors: { slug: ['This slug is already used'] } };
        if (err.code === 'P2003') return { error: 'The selected category or image no longer exists.' };
    }
    console.error('[podcasts]', err);
    return { error: 'Something went wrong. Please try again.' };
}

function refresh() {
    revalidatePath('/admin/podcasts');
    revalidatePath('/podcasts');
    revalidatePath('/');
}

export async function createPodcast(_prev: PodcastFormState, fd: FormData): Promise<PodcastFormState> {
    await requireStaff();
    const parsed = parse(fd);
    if (!parsed.success) return { fieldErrors: parsed.error.flatten().fieldErrors };

    try {
        await prisma.podcast.create({ data: toData(parsed.data) });
    } catch (err) {
        return failure(err);
    }
    refresh();
    return { ok: true };
}

export async function updatePodcast(id: number, _prev: PodcastFormState, fd: FormData): Promise<PodcastFormState> {
    await requireStaff();
    const parsed = parse(fd);
    if (!parsed.success) return { fieldErrors: parsed.error.flatten().fieldErrors };

    try {
        await prisma.podcast.update({ where: { id }, data: toData(parsed.data) });
    } catch (err) {
        if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2025') {
            return { error: 'Podcast not found.' };
        }
        return failure(err);
    }
    refresh();
    return { ok: true };
}

export async function deletePodcast(id: number) {
    await requireStaff();
    try {
        await prisma.podcast.delete({ where: { id } });
    } catch (err) {
        // P2025: already deleted
        if (!(err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2025')) throw err;
    }
    refresh();
}
