'use client';

import { useState } from 'react';
import { CircleAlert, LoaderCircle } from 'lucide-react';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import type { CategoryRow } from '@/lib/categories/schema';
import { deleteCategory } from './actions';

type Props = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    category: CategoryRow | null;
    onDeleted: (message: string) => void;
};

export function DeleteCategoryDialog({ open, onOpenChange, category, onDeleted }: Props) {
    return (
        <AlertDialog open={open} onOpenChange={onOpenChange}>
            <AlertDialogContent>
                {/* Unmounts when closed, so pending/error state resets on every open */}
                {category && <DeleteBody category={category} onDeleted={onDeleted} />}
            </AlertDialogContent>
        </AlertDialog>
    );
}

function DeleteBody({ category, onDeleted }: { category: CategoryRow; onDeleted: (message: string) => void }) {
    const [pending, setPending] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const hasPosts = category.postCount > 0;

    async function confirm() {
        if (pending || hasPosts) return;
        setPending(true);
        setError(null);

        try {
            const res = await deleteCategory(category.id);
            if (res.ok) onDeleted(res.message);
            else setError(res.message);
        } catch {
            setError('Network error. Check your connection and try again.');
        } finally {
            setPending(false);
        }
    }

    return (
        <>
            <AlertDialogHeader>
                <AlertDialogTitle>Delete “{category.name}”?</AlertDialogTitle>
                <AlertDialogDescription>
                    {hasPosts
                        ? `This category has ${category.postCount} post${category.postCount === 1 ? '' : 's'}. Move or delete them before deleting the category.`
                        : category.childCount > 0
                          ? `This can't be undone. Its ${category.childCount} subcategor${category.childCount === 1 ? 'y' : 'ies'} will become top-level categories.`
                          : "This can't be undone."}
                </AlertDialogDescription>
            </AlertDialogHeader>

            {error && (
                <div
                    role="alert"
                    className="flex gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-300"
                >
                    <CircleAlert className="mt-0.5 size-4 shrink-0" />
                    <span>{error}</span>
                </div>
            )}

            <AlertDialogFooter>
                <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
                {/* Base UI: the Action button doesn't close the dialog, we do it on success */}
                <AlertDialogAction variant="destructive" onClick={confirm} disabled={pending || hasPosts}>
                    {pending && <LoaderCircle className="animate-spin" />}
                    {pending ? 'Deleting…' : 'Delete'}
                </AlertDialogAction>
            </AlertDialogFooter>
        </>
    );
}
