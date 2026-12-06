import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { requireRole } from '@/lib/auth/guards';
import { getCategoryTree } from '@/lib/categories/queries';
import { CategoriesManager } from './categories-manager';

export const metadata: Metadata = { title: 'Categories' };

export default function CategoriesPage() {
    return (
        <div className="space-y-6">
            <div>
                <h2 className="text-2xl font-semibold tracking-tight">Categories</h2>
                <p className="mt-1 text-sm text-muted-foreground">Organize posts into categories and subcategories.</p>
            </div>

            <Suspense fallback={<TableSkeleton />}>
                <CategoriesContent />
            </Suspense>
        </div>
    );
}

async function CategoriesContent() {
    await requireRole(['ADMIN', 'EDITOR', 'AUTHOR']);
    const categories = await getCategoryTree();
    return <CategoriesManager categories={categories} />;
}

function TableSkeleton() {
    return (
        <div className="space-y-3" aria-hidden="true">
            <div className="flex justify-between gap-3">
                <Skeleton className="h-9 w-64" />
                <Skeleton className="h-9 w-36" />
            </div>
            <Skeleton className="h-72 w-full rounded-xl" />
        </div>
    );
}
