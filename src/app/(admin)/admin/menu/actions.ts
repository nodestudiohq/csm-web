'use server';

import { revalidatePath, updateTag } from 'next/cache';

import { prisma } from '@/lib/prisma';
import { Prisma } from '@/generated/prisma/client';
import { menuItemSchema, type ActionResult, type MenuItemInput } from './schema';
import { fieldErrors } from '@/lib/zod-errors';
import { requireRole } from '@/lib/auth/guards';

const FORBIDDEN: ActionResult = { ok: false, message: "You don't have permission to manage menus." };
const NOT_FOUND: ActionResult = { ok: false, message: 'This menu item no longer exists. Reload the page.' };

async function canManageMenus() {
    const session = await requireRole(['ADMIN']);
    return session.user.role === 'ADMIN';
}

function afterChange() {
    updateTag('nav-menu'); // public header
    revalidatePath('/admin/menus');
}

// Menu → sub-menu only: a parent must itself be a top-level item
async function checkParent(parentId: number | null): Promise<ActionResult | null> {
    if (parentId === null) return null;

    const parent = await prisma.menuItem.findUnique({ where: { id: parentId }, select: { parentId: true } });
    if (!parent)
        return { ok: false, message: 'Parent menu not found.', fieldErrors: { parentId: 'Parent menu not found' } };
    if (parent.parentId !== null) {
        return {
            ok: false,
            message: 'Sub-menus can only go one level deep.',
            fieldErrors: { parentId: 'Choose a top-level menu' },
        };
    }
    return null;
}

async function nextSortOrder(parentId: number | null) {
    const last = await prisma.menuItem.aggregate({ where: { parentId }, _max: { sortOrder: true } });
    return (last._max.sortOrder ?? -1) + 1;
}

export async function createMenuItem(input: MenuItemInput): Promise<ActionResult> {
    if (!(await canManageMenus())) return FORBIDDEN;

    const parsed = menuItemSchema.safeParse(input);
    if (!parsed.success) {
        return { ok: false, message: 'Please fix the highlighted fields.', fieldErrors: fieldErrors(parsed.error) };
    }
    const d = parsed.data;

    const parentProblem = await checkParent(d.parentId);
    if (parentProblem) return parentProblem;

    await prisma.menuItem.create({
        data: {
            label: d.label,
            href: d.href,
            openInNewTab: d.openInNewTab,
            isVisible: d.isVisible,
            parentId: d.parentId,
            sortOrder: await nextSortOrder(d.parentId),
        },
    });

    afterChange();
    return { ok: true, message: `Added “${d.label}”.` };
}

export async function updateMenuItem(id: number, input: MenuItemInput): Promise<ActionResult> {
    if (!(await canManageMenus())) return FORBIDDEN;

    const parsed = menuItemSchema.safeParse(input);
    if (!parsed.success) {
        return { ok: false, message: 'Please fix the highlighted fields.', fieldErrors: fieldErrors(parsed.error) };
    }
    const d = parsed.data;

    const current = await prisma.menuItem.findUnique({
        where: { id },
        select: { parentId: true, _count: { select: { children: true } } },
    });
    if (!current) return NOT_FOUND;

    if (d.parentId === id) {
        return {
            ok: false,
            message: "A menu can't be its own parent.",
            fieldErrors: { parentId: 'Choose another menu' },
        };
    }
    if (d.parentId !== null && current._count.children > 0) {
        return {
            ok: false,
            message: 'This menu has sub-items, so it must stay top-level.',
            fieldErrors: { parentId: 'Move or delete its sub-items first' },
        };
    }

    const parentProblem = await checkParent(d.parentId);
    if (parentProblem) return parentProblem;

    // Moving to another parent puts it at the end of the new group
    const reparented = d.parentId !== current.parentId;

    try {
        await prisma.menuItem.update({
            where: { id },
            data: {
                label: d.label,
                href: d.href,
                openInNewTab: d.openInNewTab,
                isVisible: d.isVisible,
                parentId: d.parentId,
                ...(reparented && { sortOrder: await nextSortOrder(d.parentId) }),
            },
        });
    } catch (e) {
        if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2025') return NOT_FOUND;
        throw e;
    }

    afterChange();
    return { ok: true, message: `Saved “${d.label}”.` };
}

export async function deleteMenuItem(id: number): Promise<ActionResult> {
    if (!(await canManageMenus())) return FORBIDDEN;

    const item = await prisma.menuItem.findUnique({
        where: { id },
        select: { label: true, _count: { select: { children: true } } },
    });
    if (!item) return NOT_FOUND;

    await prisma.menuItem.delete({ where: { id } }); // sub-items cascade

    afterChange();
    const n = item._count.children;
    return {
        ok: true,
        message: n > 0 ? `Deleted “${item.label}” and ${n} sub-item${n === 1 ? '' : 's'}.` : `Deleted “${item.label}”.`,
    };
}

export async function setMenuItemVisibility(id: number, isVisible: boolean): Promise<ActionResult> {
    if (!(await canManageMenus())) return FORBIDDEN;

    try {
        await prisma.menuItem.update({ where: { id }, data: { isVisible } });
    } catch (e) {
        if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2025') return NOT_FOUND;
        throw e;
    }

    afterChange();
    return { ok: true, message: isVisible ? 'Item is now visible.' : 'Item is now hidden.' };
}

export async function moveMenuItem(id: number, direction: 'up' | 'down'): Promise<ActionResult> {
    if (!(await canManageMenus())) return FORBIDDEN;

    const item = await prisma.menuItem.findUnique({ where: { id }, select: { parentId: true } });
    if (!item) return NOT_FOUND;

    const siblings = await prisma.menuItem.findMany({
        where: { parentId: item.parentId },
        orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
        select: { id: true },
    });

    const ids = siblings.map((s) => s.id);
    const from = ids.indexOf(id);
    const to = direction === 'up' ? from - 1 : from + 1;
    if (from === -1 || to < 0 || to >= ids.length) return { ok: true, message: '' };

    [ids[from], ids[to]] = [ids[to], ids[from]];

    // Rewrite the whole group so any duplicate sort orders are cleaned up too
    await prisma.$transaction(
        ids.map((siblingId, index) => prisma.menuItem.update({ where: { id: siblingId }, data: { sortOrder: index } }))
    );

    afterChange();
    return { ok: true, message: '' };
}
