'use server';

import { logAudit } from '@/lib/audit';
import { prisma } from '@/lib/prisma';
import { TagResult, TagRow, tagSchema } from '@/app/(admin)/admin/tags/schema';
import { fieldErrors } from '@/lib/zod-errors';
import { revalidatePath } from 'next/cache';

const errorCode = (e: unknown) => (e as { code?: string })?.code;

function refresh() {
    revalidatePath('/admin/tags');
    revalidatePath('/', 'layout'); // public menus / category pages
}

// ───────────── Create ─────────────

export async function createTag(input: unknown): Promise<TagResult> {
    const parsed = tagSchema.safeParse(input);
    if (!parsed.success) {
        return { ok: false, message: 'Please fix the highlighted fields.', fieldErrors: fieldErrors(parsed.error) };
    }
    const { name, slug, description } = parsed.data;

    try {
        await prisma.tag.create({
            data: { name, slug, description: description || null },
        });
    } catch (error) {
        if (errorCode(error) === 'P2002') {
            return {
                ok: false,
                message: 'That slug is already used.',
                fieldErrors: { slug: 'This slug is already in use' },
            };
        }
        console.error('[categories] create failed', error);
        return { ok: false, message: 'Could not create the category. Please try again.' };
    }

    await logAudit({
        type: 'CREATE',
        message: `Tag created: ${name} (${slug})`,
        ip: '',
        userId: undefined,
    });
    refresh();
    return { ok: true, message: `Tag “${name}” created.` };
}

// ───────────── Update ─────────────

export async function updateTag(id: number, input: unknown): Promise<TagResult> {
    if (!Number.isInteger(id) || id < 1) return { ok: false, message: 'Invalid tag.' };

    const parsed = tagSchema.safeParse(input);
    if (!parsed.success) {
        return { ok: false, message: 'Please fix the highlighted fields.', fieldErrors: fieldErrors(parsed.error) };
    }
    const { name, slug, description } = parsed.data;

    try {
        const existing = await prisma.tag.findUnique({ where: { id }, select: { id: true } });
        if (!existing) return { ok: false, message: 'This tag no longer exists. Refresh the page.' };

        await prisma.tag.update({
            where: { id },
            data: { name, slug, description: description || null },
        });
    } catch (error) {
        if (errorCode(error) === 'P2002') {
            return {
                ok: false,
                message: 'That slug is already used.',
                fieldErrors: { slug: 'This slug is already in use' },
            };
        }
        console.error('[categories] update failed', error);
        return { ok: false, message: 'Could not save the tag. Please try again.' };
    }

    await logAudit({
        type: 'UPDATE',
        message: `Tag updated: ${name} (${slug})`,
        ip: '',
        userId: undefined,
    });
    refresh();
    return { ok: true, message: `Tag “${name}” saved.` };
}
