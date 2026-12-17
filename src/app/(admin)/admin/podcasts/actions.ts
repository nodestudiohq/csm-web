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

// Server actions are public POST endpoints, so check auth here too, not only in proxy.ts
async function requireAdmin() {
    const session = await auth();
    if (!session?.user) redirect('/login');
    // add your role check here, e.g. if (session.user.role !== 'ADMIN') redirect('/')
}

const blank = (v: FormDataEntryValue | null) => {
    const s = typeof v === 'string' ? v.trim() : '';
    return s === '' ? undefined : s;
};

const schema = z.object({
    title: z.string().min(1, 'Title is required').max(200),
    slug: z.string().max(200).optional(),
    youtubeUrl: z
        .string()
        .min(1, 'YouTube URL is required')
        .refine((v) => parseYoutubeId(v) !== null, 'Enter a valid YouTube URL'),
    createdAt: z
        .string()
        .regex(/^\d{4}-\d{2}-\d{2}$/, 'Pick a valid date')
        .refine((v) => !Number.isNaN(new Date(`${v}T00:00:00Z`).getTime()), 'Pick a valid date'),
});

function parse(fd: FormData) {
    return schema.safeParse({
        title: blank(fd.get('title')),
        slug: blank(fd.get('slug')),
        youtubeUrl: blank(fd.get('youtubeUrl')),
        createdAt: blank(fd.get('createdAt')),
    });
}

function toData(d: z.infer<typeof schema>) {
    return {
        title: d.title,
        slug: slugify(d.slug || d.title),
        youtubeId: parseYoutubeId(d.youtubeUrl)!,
        createdAt: new Date(`${d.createdAt}T00:00:00Z`), // stored as UTC midnight
    };
}

function failure(err: unknown): PodcastFormState {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        return { fieldErrors: { slug: ['This slug is already used'] } };
    }
    console.error('[podcasts]', err);
    return { error: 'Something went wrong. Please try again.' };
}

export async function createPodcast(_prev: PodcastFormState, fd: FormData): Promise<PodcastFormState> {
    await requireAdmin();

    const parsed = parse(fd);
    if (!parsed.success) return { fieldErrors: parsed.error.flatten().fieldErrors };

    try {
        await prisma.podcast.create({ data: toData(parsed.data) });
    } catch (err) {
        return failure(err);
    }

    revalidatePath('/admin/podcasts');
    redirect('/admin/podcasts');
}

export async function updatePodcast(id: number, _prev: PodcastFormState, fd: FormData): Promise<PodcastFormState> {
    await requireAdmin();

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

    revalidatePath('/admin/podcasts');
    redirect('/admin/podcasts');
}

export async function deletePodcast(id: number) {
    await requireAdmin();
    try {
        await prisma.podcast.delete({ where: { id } });
    } catch (err) {
        // P2025: already deleted
        if (!(err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2025')) throw err;
    }
    revalidatePath('/admin/podcasts');
}
