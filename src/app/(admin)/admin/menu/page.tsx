import { Suspense } from 'react';
import { io } from 'next/cache';

import { prisma } from '@/lib/prisma';
import { PostStatus, PostType } from '@/generated/prisma/client';

import { MenuManager } from './menu-manager';

export const metadata = { title: 'Menus' };

export default function MenusPage() {
    return (
        <div className="space-y-6 p-6">
            <div>
                <h1 className="text-2xl font-semibold tracking-tight">Navigation menu</h1>
                <p className="text-sm text-muted-foreground">
                    Menus and their sub-menus, in the order they appear on the site.
                </p>
            </div>

            <Suspense fallback={<MenuSkeleton />}>
                <MenuLoader />
            </Suspense>
        </div>
    );
}

function MenuSkeleton() {
    return (
        <div className="rounded-md border" aria-busy="true">
            {Array.from({ length: 5 }, (_, i) => (
                <div key={i} className="flex h-14 items-center gap-3 border-b px-4 last:border-b-0">
                    <div className="h-4 w-40 animate-pulse rounded bg-muted" />
                    <div className="h-4 w-24 animate-pulse rounded bg-muted" />
                </div>
            ))}
        </div>
    );
}

async function MenuLoader() {
    await io();

    const [items, categories, pages] = await Promise.all([
        prisma.menuItem.findMany({
            orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
            select: {
                id: true,
                label: true,
                href: true,
                openInNewTab: true,
                isVisible: true,
                sortOrder: true,
                parentId: true,
            },
        }),
        prisma.category.findMany({ orderBy: { name: 'asc' }, select: { id: true, name: true, slug: true } }),
        prisma.post.findMany({
            where: { type: PostType.PAGE, status: PostStatus.PUBLISHED },
            orderBy: { title: 'asc' },
            select: { id: true, title: true, slug: true },
        }),
    ]);

    return <MenuManager items={items} categories={categories} pages={pages} />;
}
