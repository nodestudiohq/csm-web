'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { auth } from '@/lib/auth/auth';
import { prisma } from '@/lib/prisma';
import { Prisma } from '@/generated/prisma/client';

export type NewsletterFormState = {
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

const schema = z.object({
    date: z
        .string()
        .regex(/^\d{4}-\d{2}-\d{2}$/, 'Pick a valid date')
        .refine((v) => !Number.isNaN(new Date(`${v}T00:00:00Z`).getTime()), 'Pick a valid date'),
    content: z
        .string()
        .trim()
        .min(50, 'Paste the newsletter HTML')
        .max(1_000_000, 'The HTML is too large (1 MB max)')
        .refine((v) => /<[a-z][\s\S]*>/i.test(v), 'This does not look like HTML'),
    isActive: z.enum(['true', 'false']).transform((v) => v === 'true'),
});

function parse(fd: FormData) {
    return schema.safeParse({
        date: String(fd.get('date') ?? ''),
        content: String(fd.get('content') ?? ''),
        isActive: String(fd.get('isActive') ?? 'true'),
    });
}

// 2026-12-26, then 2026-12-26-2, -3 ... if the date is already used
async function uniqueSlug(date: string) {
    for (let n = 1; ; n++) {
        const slug = n === 1 ? date : `${date}-${n}`;
        if (!(await prisma.newsletter.findUnique({ where: { slug }, select: { id: true } }))) return slug;
    }
}

function refresh(slug?: string) {
    revalidatePath('/admin/newsletters');
    revalidatePath('/newsletters');
    if (slug) revalidatePath(`/newsletters/${slug}`);
}

export async function createNewsletter(_prev: NewsletterFormState, fd: FormData): Promise<NewsletterFormState> {
    await requireStaff();
    const parsed = parse(fd);
    if (!parsed.success) return { fieldErrors: parsed.error.flatten().fieldErrors };

    const { date, content, isActive } = parsed.data;

    try {
        const slug = await uniqueSlug(date);
        await prisma.newsletter.create({
            data: { slug, content, isActive, sentAt: new Date(`${date}T00:00:00Z`) },
        });
        refresh(slug);
    } catch (err) {
        if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
            return { error: 'Another issue was saved at the same moment. Please try again.' };
        }
        console.error('[newsletters]', err);
        return { error: 'Something went wrong. Please try again.' };
    }
    return { ok: true };
}

export async function updateNewsletter(
    id: number,
    _prev: NewsletterFormState,
    fd: FormData
): Promise<NewsletterFormState> {
    await requireStaff();
    const parsed = parse(fd);
    if (!parsed.success) return { fieldErrors: parsed.error.flatten().fieldErrors };

    const { date, content, isActive } = parsed.data;

    try {
        // the slug is kept, so a shared link never breaks when the date or text is corrected
        const n = await prisma.newsletter.update({
            where: { id },
            data: { content, isActive, sentAt: new Date(`${date}T00:00:00Z`) },
            select: { slug: true },
        });
        refresh(n.slug);
    } catch (err) {
        if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2025') {
            return { error: 'This newsletter no longer exists.' };
        }
        console.error('[newsletters]', err);
        return { error: 'Something went wrong. Please try again.' };
    }
    return { ok: true };
}

export async function deleteNewsletter(id: number) {
    await requireStaff();
    try {
        const n = await prisma.newsletter.delete({ where: { id }, select: { slug: true } });
        refresh(n.slug);
    } catch (err) {
        if (!(err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2025')) throw err;
        refresh();
    }
}

// Loaded when the edit dialog opens, so the list page never sends every issue's HTML to the browser
export async function getNewsletterForEdit(id: number) {
    await requireStaff();
    const n = await prisma.newsletter.findUnique({
        where: { id },
        select: { sentAt: true, content: true, isActive: true },
    });
    return n ? { date: n.sentAt.toISOString().slice(0, 10), content: n.content, isActive: n.isActive } : null;
}
