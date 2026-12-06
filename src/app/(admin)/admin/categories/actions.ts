'use server';

import { headers } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth/guards';
import { getClientIp, logAudit } from '@/lib/audit';
import { fieldErrors } from '@/lib/zod-errors';
import { categorySchema, type CategoryResult } from '@/lib/categories/schema';

// Server actions are public endpoints: check the role in every one.
async function staff() {
    const session = await requireRole(['ADMIN', 'EDITOR']);
    return { userId: Number(session.user.id), ip: getClientIp(await headers()) };
}

const errorCode = (e: unknown) => (e as { code?: string })?.code;

function refresh() {
    revalidatePath('/admin/categories');
    revalidatePath('/', 'layout'); // public menus / category pages
}

/** Would making `newParentId` the parent of `id` create a loop? */
async function createsCycle(id: number, newParentId: number) {
    const all = await prisma.category.findMany({ select: { id: true, parentId: true } });
    const parentOf = new Map(all.map((c) => [c.id, c.parentId]));

    const seen = new Set<number>();
    let current: number | null | undefined = newParentId;
    while (current != null) {
        if (current === id || seen.has(current)) return true;
        seen.add(current);
        current = parentOf.get(current);
    }
    return false;
}

// ───────────── Create ─────────────

export async function createCategory(input: unknown): Promise<CategoryResult> {
    const { userId, ip } = await staff();

    const parsed = categorySchema.safeParse(input);
    if (!parsed.success) {
        return { ok: false, message: 'Please fix the highlighted fields.', fieldErrors: fieldErrors(parsed.error) };
    }
    const { name, slug, description, parentId } = parsed.data;

    try {
        if (parentId !== null) {
            const parent = await prisma.category.findUnique({ where: { id: parentId }, select: { id: true } });
            if (!parent)
                return {
                    ok: false,
                    message: 'That parent category no longer exists.',
                    fieldErrors: { parentId: 'Choose another parent' },
                };
        }

        await prisma.category.create({
            data: { name, slug, description: description || null, parentId },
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

    await logAudit({ type: 'CREATE', message: `Category created: ${name} (${slug})`, ip, userId });
    refresh();
    return { ok: true, message: `Category “${name}” created.` };
}

// ───────────── Update ─────────────

export async function updateCategory(id: number, input: unknown): Promise<CategoryResult> {
    const { userId, ip } = await staff();

    if (!Number.isInteger(id) || id < 1) return { ok: false, message: 'Invalid category.' };

    const parsed = categorySchema.safeParse(input);
    if (!parsed.success) {
        return { ok: false, message: 'Please fix the highlighted fields.', fieldErrors: fieldErrors(parsed.error) };
    }
    const { name, slug, description, parentId } = parsed.data;

    try {
        const existing = await prisma.category.findUnique({ where: { id }, select: { id: true } });
        if (!existing) return { ok: false, message: 'This category no longer exists. Refresh the page.' };

        if (parentId !== null) {
            if (parentId === id || (await createsCycle(id, parentId))) {
                return {
                    ok: false,
                    message: "A category can't be placed inside itself or one of its subcategories.",
                    fieldErrors: { parentId: 'Choose a different parent' },
                };
            }
            const parent = await prisma.category.findUnique({ where: { id: parentId }, select: { id: true } });
            if (!parent)
                return {
                    ok: false,
                    message: 'That parent category no longer exists.',
                    fieldErrors: { parentId: 'Choose another parent' },
                };
        }

        await prisma.category.update({
            where: { id },
            data: { name, slug, description: description || null, parentId },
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
        return { ok: false, message: 'Could not save the category. Please try again.' };
    }

    await logAudit({ type: 'UPDATE', message: `Category updated: ${name} (${slug})`, ip, userId });
    refresh();
    return { ok: true, message: `Category “${name}” saved.` };
}

// ───────────── Delete ─────────────

export async function deleteCategory(id: number): Promise<CategoryResult> {
    const { userId, ip } = await staff();

    if (!Number.isInteger(id) || id < 1) return { ok: false, message: 'Invalid category.' };

    try {
        const category = await prisma.category.findUnique({
            where: { id },
            select: { name: true, slug: true, _count: { select: { postCategories: true } } },
        });
        if (!category) return { ok: false, message: 'This category was already deleted.' };

        // Posts must always have a category, so refuse instead of orphaning them
        if (category._count.postCategories > 0) {
            return {
                ok: false,
                message: `“${category.name}” still has ${category._count.postCategories} post${category._count.postCategories === 1 ? '' : 's'}. Move or delete them first.`,
            };
        }

        // Subcategories become top-level (onDelete: SetNull in the schema)
        await prisma.category.delete({ where: { id } });

        await logAudit({
            type: 'DELETE',
            message: `Category deleted: ${category.name} (${category.slug})`,
            ip,
            userId,
        });
        refresh();
        return { ok: true, message: `Category “${category.name}” deleted.` };
    } catch (error) {
        // P2003 = a post was added between our check and the delete
        if (errorCode(error) === 'P2003') {
            return { ok: false, message: 'This category still has posts. Move or delete them first.' };
        }
        console.error('[categories] delete failed', error);
        return { ok: false, message: 'Could not delete the category. Please try again.' };
    }
}
