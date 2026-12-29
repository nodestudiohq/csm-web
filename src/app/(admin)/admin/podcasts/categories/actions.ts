'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { auth } from '@/lib/auth/auth';
import { prisma } from '@/lib/prisma';
import { slugify } from '@/lib/slug';
import { Prisma } from '@/generated/prisma/client';

export type CategoryFormState = {
    ok?: boolean;
    error?: string;
    fieldErrors?: Record<string, string[] | undefined>;
};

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
    name: z.string().min(2, 'Name is too short').max(100),
    slug: z.string().max(100).optional(),
    description: z.string().max(255).optional(),
});

function parse(fd: FormData) {
    return schema.safeParse({
        name: blank(fd.get('name')),
        slug: blank(fd.get('slug')),
        description: blank(fd.get('description')),
    });
}

const toData = (d: z.infer<typeof schema>) => ({
    name: d.name,
    slug: slugify(d.slug || d.name),
    description: d.description ?? null,
});

function failure(err: unknown): CategoryFormState {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        return { fieldErrors: { slug: ['This slug is already used'] } };
    }
    console.error('[podcast-categories]', err);
    return { error: 'Something went wrong. Please try again.' };
}

function refresh() {
    revalidatePath('/admin/podcasts');
    revalidatePath('/admin/podcasts/categories');
    revalidatePath('/podcasts');
}

export async function createPodcastCategory(_p: CategoryFormState, fd: FormData): Promise<CategoryFormState> {
    await requireStaff();
    const parsed = parse(fd);
    if (!parsed.success) return { fieldErrors: parsed.error.flatten().fieldErrors };
    try {
        await prisma.podcastCategory.create({ data: toData(parsed.data) });
    } catch (err) {
        return failure(err);
    }
    refresh();
    return { ok: true };
}

export async function updatePodcastCategory(
    id: number,
    _p: CategoryFormState,
    fd: FormData
): Promise<CategoryFormState> {
    await requireStaff();
    const parsed = parse(fd);
    if (!parsed.success) return { fieldErrors: parsed.error.flatten().fieldErrors };
    try {
        await prisma.podcastCategory.update({ where: { id }, data: toData(parsed.data) });
    } catch (err) {
        return failure(err);
    }
    refresh();
    return { ok: true };
}

export async function deletePodcastCategory(id: number): Promise<{ ok: boolean; message: string }> {
    await requireStaff();
    try {
        await prisma.podcastCategory.delete({ where: { id } });
    } catch (err) {
        if (err instanceof Prisma.PrismaClientKnownRequestError) {
            if (err.code === 'P2003') {
                return { ok: false, message: 'This category still has podcasts. Move or delete them first.' };
            }
            if (err.code === 'P2025') {
                refresh();
                return { ok: true, message: 'Category deleted.' };
            }
        }
        console.error('[podcast-categories]', err);
        return { ok: false, message: 'Could not delete. Please try again.' };
    }
    refresh();
    return { ok: true, message: 'Category deleted.' };
}
