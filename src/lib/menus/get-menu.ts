import { cacheLife, cacheTag } from 'next/cache';

import { prisma } from '@/lib/prisma';

export type NavLink = { id: number; label: string; href: string; openInNewTab: boolean };
export type NavItem = NavLink & { children: NavLink[] };

// Public navigation. Cached until the admin changes the menu (actions call updateTag('nav-menu')).
export async function getNavMenu(): Promise<NavItem[]> {
    'use cache';
    cacheTag('nav-menu');
    cacheLife('days');

    const rows = await prisma.menuItem.findMany({
        where: { isVisible: true },
        orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
        select: { id: true, label: true, href: true, openInNewTab: true, parentId: true },
    });

    const toLink = ({ id, label, href, openInNewTab }: (typeof rows)[number]): NavLink => ({
        id,
        label,
        href,
        openInNewTab,
    });

    // Children of a hidden menu are dropped with it, since only visible top-level items start the tree
    return rows
        .filter((r) => r.parentId === null)
        .map((top) => ({
            ...toLink(top),
            children: rows.filter((r) => r.parentId === top.id).map(toLink),
        }));
}
