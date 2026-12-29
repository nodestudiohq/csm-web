import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { listPodcastCategories } from '../queries';
import { CategoryDialog, DeleteCategoryButton } from './category-dialog';

export const metadata: Metadata = { title: 'Podcast categories', robots: { index: false } };

export default function Page() {
    return (
        <Suspense fallback={<div className="p-6 text-sm">Loading…</div>}>
            <List />
        </Suspense>
    );
}

async function List() {
    const categories = await listPodcastCategories();

    return (
        <div className="mx-auto w-full max-w-4xl space-y-6 p-6">
            <Link
                href="/admin/podcasts"
                className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
            >
                <ArrowLeft className="size-4" /> Podcasts
            </Link>

            <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-1">
                    <h1 className="text-2xl font-semibold tracking-tight">Podcast categories</h1>
                    <p className="text-sm text-muted-foreground">Every episode belongs to one category.</p>
                </div>
                <CategoryDialog />
            </div>

            <div className="overflow-hidden rounded-xl border bg-card shadow-sm">
                <Table>
                    <TableHeader className="bg-muted/50">
                        <TableRow className="hover:bg-transparent">
                            <TableHead className="pl-4">Name</TableHead>
                            <TableHead>Slug</TableHead>
                            <TableHead className="w-24">Episodes</TableHead>
                            <TableHead className="w-28 pr-4 text-right">Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {categories.length === 0 && (
                            <TableRow className="hover:bg-transparent">
                                <TableCell colSpan={4} className="py-12 text-center text-sm text-muted-foreground">
                                    No categories yet.
                                </TableCell>
                            </TableRow>
                        )}
                        {categories.map((c) => (
                            <TableRow key={c.id}>
                                <TableCell className="py-3 pl-4">
                                    <div className="font-medium">{c.name}</div>
                                    {c.description && (
                                        <div className="text-xs text-muted-foreground">{c.description}</div>
                                    )}
                                </TableCell>
                                <TableCell className="py-3 font-mono text-xs text-muted-foreground">
                                    /{c.slug}
                                </TableCell>
                                <TableCell className="py-3 tabular-nums">{c._count.podcasts}</TableCell>
                                <TableCell className="py-3 pr-4">
                                    <div className="flex justify-end gap-1">
                                        <CategoryDialog
                                            category={{
                                                id: c.id,
                                                name: c.name,
                                                slug: c.slug,
                                                description: c.description,
                                            }}
                                        />
                                        <DeleteCategoryButton id={c.id} name={c.name} />
                                    </div>
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </div>
        </div>
    );
}
