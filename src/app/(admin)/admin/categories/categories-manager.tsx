'use client';

import { useEffect, useState } from 'react';
import { CircleCheck, FolderPlus, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { CategoryRow } from '@/lib/categories/schema';
import { CategoryFormDialog } from './category-form-dialog';
import { DeleteCategoryDialog } from './delete-category-dialog';

export function CategoriesManager({ categories }: { categories: CategoryRow[] }) {
    const [query, setQuery] = useState('');
    const [notice, setNotice] = useState<string | null>(null);

    // `target` stays set while a dialog animates closed, `open` controls visibility
    const [formOpen, setFormOpen] = useState(false);
    const [formTarget, setFormTarget] = useState<CategoryRow | null>(null);
    const [deleteOpen, setDeleteOpen] = useState(false);
    const [deleteTarget, setDeleteTarget] = useState<CategoryRow | null>(null);

    useEffect(() => {
        if (!notice) return;
        const t = setTimeout(() => setNotice(null), 5000);
        return () => clearTimeout(t);
    }, [notice]);

    const q = query.trim().toLowerCase();
    const searching = q.length > 0;
    const visible = searching
        ? categories.filter((c) => c.name.toLowerCase().includes(q) || c.slug.includes(q))
        : categories;

    const openCreate = () => {
        setFormTarget(null);
        setFormOpen(true);
    };
    const openEdit = (c: CategoryRow) => {
        setFormTarget(c);
        setFormOpen(true);
    };
    const openDelete = (c: CategoryRow) => {
        setDeleteTarget(c);
        setDeleteOpen(true);
    };

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="relative w-full sm:w-72">
                    <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Search categories…"
                        aria-label="Search categories"
                        className="pl-8"
                    />
                </div>
                <Button onClick={openCreate}>
                    <Plus /> New category
                </Button>
            </div>

            {notice && (
                <div
                    role="status"
                    className="flex items-center gap-2 rounded-lg border border-green-200 bg-green-50 px-3 py-2.5 text-sm text-green-800 dark:border-green-900 dark:bg-green-950 dark:text-green-300"
                >
                    <CircleCheck className="size-4 shrink-0" />
                    <span className="flex-1">{notice}</span>
                    <button
                        onClick={() => setNotice(null)}
                        aria-label="Dismiss"
                        className="opacity-70 hover:opacity-100"
                    >
                        <X className="size-4" />
                    </button>
                </div>
            )}

            {categories.length === 0 ? (
                <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed py-16 text-center">
                    <FolderPlus className="size-8 text-muted-foreground" />
                    <div>
                        <p className="font-medium">No categories yet</p>
                        <p className="text-sm text-muted-foreground">
                            Create your first category to start organizing posts.
                        </p>
                    </div>
                    <Button onClick={openCreate}>
                        <Plus /> New category
                    </Button>
                </div>
            ) : (
                <div className="rounded-xl border">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Name</TableHead>
                                <TableHead className="hidden sm:table-cell">Slug</TableHead>
                                <TableHead className="w-20 text-right">Posts</TableHead>
                                <TableHead className="w-24 text-right">
                                    <span className="sr-only">Actions</span>
                                </TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {visible.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={4} className="py-10 text-center text-muted-foreground">
                                        No categories match “{query.trim()}”.
                                    </TableCell>
                                </TableRow>
                            ) : (
                                visible.map((c) => (
                                    <TableRow key={c.id}>
                                        <TableCell>
                                            <div style={{ paddingLeft: searching ? 0 : c.depth * 20 }}>
                                                <p className="font-medium">
                                                    {!searching && c.depth > 0 && (
                                                        <span className="mr-1.5 text-muted-foreground">└</span>
                                                    )}
                                                    {c.name}
                                                </p>
                                                {c.description && (
                                                    <p className="line-clamp-1 text-xs text-muted-foreground">
                                                        {c.description}
                                                    </p>
                                                )}
                                                <p className="text-xs text-muted-foreground sm:hidden">/{c.slug}</p>
                                            </div>
                                        </TableCell>
                                        <TableCell className="hidden sm:table-cell">
                                            <code className="rounded bg-muted px-1.5 py-0.5 text-xs">{c.slug}</code>
                                        </TableCell>
                                        <TableCell className="text-right tabular-nums">{c.postCount}</TableCell>
                                        <TableCell>
                                            <div className="flex justify-end gap-1">
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    aria-label={`Edit ${c.name}`}
                                                    onClick={() => openEdit(c)}
                                                >
                                                    <Pencil />
                                                </Button>
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    aria-label={`Delete ${c.name}`}
                                                    onClick={() => openDelete(c)}
                                                >
                                                    <Trash2 />
                                                </Button>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </div>
            )}

            <CategoryFormDialog
                open={formOpen}
                onOpenChange={setFormOpen}
                category={formTarget}
                categories={categories}
                onSaved={(message) => {
                    setFormOpen(false);
                    setNotice(message);
                }}
            />

            <DeleteCategoryDialog
                open={deleteOpen}
                onOpenChange={setDeleteOpen}
                category={deleteTarget}
                onDeleted={(message) => {
                    setDeleteOpen(false);
                    setNotice(message);
                }}
            />
        </div>
    );
}
